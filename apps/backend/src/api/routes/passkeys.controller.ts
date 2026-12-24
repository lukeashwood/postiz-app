import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { User } from '@prisma/client';
import { Request } from 'express';
import { GetUserFromRequest } from '@gitroom/nestjs-libraries/user/user.from.request';
import { PasskeysService } from '@gitroom/nestjs-libraries/database/prisma/passkeys/passkeys.service';
import { AddPasskeyDto } from '@gitroom/nestjs-libraries/dtos/passkeys/passkey.dto';

@ApiTags('Passkeys')
@Controller('/passkeys')
export class PasskeysController {
  constructor(private _passkeysService: PasskeysService) {}

  // an admin in someone's account must not leave with a key to it
  private refuseImpersonate(req: Request) {
    if (req.cookies.impersonate || req.headers.impersonate) {
      throw new HttpException(
        'Passkeys cannot be changed while impersonating',
        400
      );
    }
  }

  @Get('/')
  async getPasskeys(@GetUserFromRequest() user: User) {
    return this._passkeysService.getPasskeys(user.id);
  }

  @Post('/options')
  async addOptions(@GetUserFromRequest() user: User, @Req() req: Request) {
    this.refuseImpersonate(req);
    return this._passkeysService.addOptions(user);
  }

  @Post('/')
  async addPasskey(
    @GetUserFromRequest() user: User,
    @Req() req: Request,
    @Body() body: AddPasskeyDto
  ) {
    this.refuseImpersonate(req);
    return this._passkeysService.addPasskey(user, body);
  }

  @Delete('/:id')
  async deletePasskey(
    @GetUserFromRequest() user: User,
    @Req() req: Request,
    @Param('id') id: string
  ) {
    this.refuseImpersonate(req);
    return this._passkeysService.deletePasskey(user.id, id);
  }
}
