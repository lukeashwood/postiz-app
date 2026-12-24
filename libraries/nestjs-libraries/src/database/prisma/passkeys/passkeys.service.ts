import { HttpException, Injectable } from '@nestjs/common';
import { User } from '@prisma/client';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { PasskeysRepository } from '@gitroom/nestjs-libraries/database/prisma/passkeys/passkeys.repository';
import {
  AddPasskeyDto,
  LoginPasskeyDto,
} from '@gitroom/nestjs-libraries/dtos/passkeys/passkey.dto';
import { ioRedis } from '@gitroom/nestjs-libraries/redis/redis.service';
import { makeSecureId } from '@gitroom/nestjs-libraries/services/make.secure.id';
import { EmailService } from '@gitroom/nestjs-libraries/services/email.service';

const MAX_PASSKEYS = 20;

@Injectable()
export class PasskeysService {
  constructor(
    private _passkeysRepository: PasskeysRepository,
    private _emailService: EmailService
  ) {}

  // a passkey belongs to the address of the app: one made on another domain
  // doesn't sign in here
  private site() {
    const { hostname, origin } = new URL(process.env.FRONTEND_URL!);
    return { rpID: hostname, origin };
  }

  private async storeChallenge(key: string, challenge: string) {
    await ioRedis.set(`passkey:${key}`, challenge, 'EX', 300);
  }

  // a challenge is good for one try, only the request that deletes it uses it
  private async takeChallenge(key: string) {
    const challenge = await ioRedis.get(`passkey:${key}`);
    if (!challenge || !(await ioRedis.del(`passkey:${key}`))) {
      throw new HttpException('The request expired, please try again', 400);
    }
    return challenge;
  }

  getPasskeys(userId: string) {
    return this._passkeysRepository.getPasskeysByUserId(userId);
  }

  async addOptions(user: User) {
    const passkeys = await this._passkeysRepository.getCredentialsByUserId(
      user.id
    );
    if (passkeys.length >= MAX_PASSKEYS) {
      throw new HttpException('You have too many passkeys', 400);
    }

    const options = await generateRegistrationOptions({
      rpName: 'Zen Social',
      rpID: this.site().rpID,
      userID: new TextEncoder().encode(user.id),
      userName: user.email || user.id,
      attestationType: 'none',
      excludeCredentials: passkeys.map((p) => ({
        id: p.credentialId,
        transports: JSON.parse(p.transports),
      })),
      // discoverable, so the login page doesn't ask for an email first
      authenticatorSelection: {
        residentKey: 'required',
        userVerification: 'required',
      },
    });

    await this.storeChallenge(`add:${user.id}`, options.challenge);
    return options;
  }

  async addPasskey(user: User, body: AddPasskeyDto) {
    const { rpID, origin } = this.site();
    const expectedChallenge = await this.takeChallenge(`add:${user.id}`);
    const { verified, registrationInfo } = await verifyRegistrationResponse({
      response: body.response,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
    }).catch(() => ({ verified: false, registrationInfo: undefined }));

    if (!verified || !registrationInfo) {
      throw new HttpException('Could not add the passkey', 400);
    }

    const { credential } = registrationInfo;
    const passkey = await this._passkeysRepository.createPasskey(user.id, {
      name: body.name.trim() || 'Passkey',
      credentialId: credential.id,
      publicKey: Buffer.from(credential.publicKey).toString('base64url'),
      counter: credential.counter,
      transports: JSON.stringify(credential.transports || []),
    });

    // a new way into the account, the owner should hear of it. A mail that
    // fails doesn't undo the passkey
    try {
      await this._emailService.sendEmail(
        user.email,
        'A passkey was added to your account',
        'A passkey was added to your Zen Social account and can now be used to sign in.<br />If this was not you, remove it in Settings and reset your password.',
        'top'
      );
    } catch (err) {
      console.error('Could not send the passkey email', err);
    }

    return passkey;
  }

  deletePasskey(userId: string, id: string) {
    return this._passkeysRepository.deletePasskey(userId, id);
  }

  async loginOptions() {
    const options = await generateAuthenticationOptions({
      rpID: this.site().rpID,
      userVerification: 'required',
    });
    const id = makeSecureId(32);
    await this.storeChallenge(`login:${id}`, options.challenge);
    return { id, options };
  }

  // the id of the user the passkey belongs to
  async verifyLogin(body: LoginPasskeyDto) {
    const { rpID, origin } = this.site();
    const expectedChallenge = await this.takeChallenge(`login:${body.id}`);
    const passkey =
      /^[\w-]+$/.test(String(body.response.id)) &&
      (await this._passkeysRepository.getPasskeyByCredentialId(
        String(body.response.id)
      ));
    if (!passkey) {
      throw new HttpException('This passkey is not linked to an account', 400);
    }

    const { verified, authenticationInfo } = await verifyAuthenticationResponse(
      {
        response: body.response,
        expectedChallenge,
        expectedOrigin: origin,
        expectedRPID: rpID,
        requireUserVerification: true,
        credential: {
          id: passkey.credentialId,
          publicKey: new Uint8Array(Buffer.from(passkey.publicKey, 'base64url')),
          counter: Number(passkey.counter),
          transports: JSON.parse(passkey.transports),
        },
      }
    ).catch(() => ({ verified: false, authenticationInfo: undefined }));

    if (!verified || !authenticationInfo) {
      throw new HttpException('Could not sign in with this passkey', 400);
    }

    await this._passkeysRepository.passkeyUsed(
      passkey.id,
      authenticationInfo.newCounter
    );
    return passkey.userId;
  }
}
