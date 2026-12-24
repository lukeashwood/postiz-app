import { IsDefined, IsObject, IsString, MaxLength } from 'class-validator';
import type {
  AuthenticationResponseJSON,
  RegistrationResponseJSON,
} from '@simplewebauthn/server';

export class AddPasskeyDto {
  @IsString()
  @IsDefined()
  @MaxLength(100)
  name: string;

  @IsObject()
  @IsDefined()
  response: RegistrationResponseJSON;
}

export class LoginPasskeyDto {
  @IsString()
  @IsDefined()
  @MaxLength(64)
  id: string;

  @IsObject()
  @IsDefined()
  response: AuthenticationResponseJSON;
}
