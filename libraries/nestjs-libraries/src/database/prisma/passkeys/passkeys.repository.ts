import { PrismaRepository } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PasskeysRepository {
  constructor(private _passkey: PrismaRepository<'passkey'>) {}

  getPasskeysByUserId(userId: string) {
    return this._passkey.model.passkey.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        name: true,
        createdAt: true,
        lastUsedAt: true,
      },
    });
  }

  getCredentialsByUserId(userId: string) {
    return this._passkey.model.passkey.findMany({
      where: { userId },
      select: { credentialId: true, transports: true },
    });
  }

  getPasskeyByCredentialId(credentialId: string) {
    return this._passkey.model.passkey.findUnique({
      where: { credentialId },
    });
  }

  createPasskey(
    userId: string,
    data: {
      name: string;
      credentialId: string;
      publicKey: string;
      counter: number;
      transports: string;
    }
  ) {
    return this._passkey.model.passkey.create({
      data: { ...data, userId },
      select: { id: true },
    });
  }

  passkeyUsed(id: string, counter: number) {
    return this._passkey.model.passkey.update({
      where: { id },
      data: { counter, lastUsedAt: new Date() },
      select: { id: true },
    });
  }

  // a sign-in key is removed for good, not hidden with a deletedAt
  deletePasskey(userId: string, id: string) {
    return this._passkey.model.passkey.deleteMany({
      where: { id, userId },
    });
  }
}
