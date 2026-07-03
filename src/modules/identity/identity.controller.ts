import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { Request } from 'express';
import { Throttle } from '@nestjs/throttler';
import { IdentityService } from './identity.service';
import {
  ChangePinDto, ClaimAccountDto, CreateUserDto, GrantModulePermissionDto,
  LoginDto, RequestPinResetDto, ResetPinDto, UpdateProfileDto,
} from './dto/identity.dto';
import { Public, Roles } from '../../common/auth/roles.decorator';

@Controller('api/v1')
export class IdentityController {
  constructor(private readonly identity: IdentityService) {}

  @Public()
  @Throttle({ short: { limit: 5, ttl: 60_000 } })
  @Post('auth/login')
  login(@Body() dto: LoginDto, @Req() req: Request) {
    return this.identity.login(dto, { ip: req.ip, userAgent: req.headers['user-agent'] });
  }

  @Post('auth/logout')
  logout(@Headers('authorization') auth: string) {
    return this.identity.logout(auth?.slice('Bearer '.length));
  }

  /** Public: get display name from a claim token (no auth). */
  @Public()
  @Get('auth/claim-info/:token')
  getClaimInfo(@Param('token') token: string) {
    return this.identity.getClaimTokenInfo(token);
  }

  /** Public: resident activates their account (sets email, phone, PIN). Returns JWT. */
  @Public()
  @Throttle({ short: { limit: 3, ttl: 60_000 } })
  @Post('auth/claim-account')
  claimAccount(@Body() dto: ClaimAccountDto) {
    return this.identity.claimAccount(dto);
  }

  /** Public: request a PIN reset link by email or phone. */
  @Public()
  @Throttle({ short: { limit: 3, ttl: 60_000 } })
  @Post('auth/request-pin-reset')
  requestPinReset(@Body() dto: RequestPinResetDto) {
    return this.identity.requestPinReset(dto);
  }

  /** Public: set new PIN using a valid reset token. */
  @Public()
  @Throttle({ short: { limit: 3, ttl: 60_000 } })
  @Post('auth/reset-pin')
  resetPin(@Body() dto: ResetPinDto) {
    return this.identity.resetPin(dto);
  }

  /** Resident or Admin updates their own profile info. */
  @Roles('ADMIN', 'RESIDENT', 'OWNER')
  @Patch('auth/profile')
  updateMyProfile(@Body() dto: UpdateProfileDto) {
    return this.identity.updateMyProfile(dto);
  }

  /** Resident changes their own PIN (requires current PIN). */
  @Roles('ADMIN', 'RESIDENT', 'OWNER')
  @Post('auth/change-pin')
  changePin(@Body() dto: ChangePinDto) {
    return this.identity.changePin(dto);
  }

  @Roles('ADMIN', 'OWNER')
  @Post('users')
  createUser(@Body() dto: CreateUserDto) {
    return this.identity.createUser(dto);
  }

  @Roles('ADMIN', 'OWNER')
  @Get('users')
  listUsers(@Query('role') role?: string) {
    return this.identity.listUsers(role);
  }

  @Roles('ADMIN', 'RESIDENT', 'PROSPECT', 'OWNER')
  @Get('users/:id')
  getUser(@Param('id') id: string) {
    return this.identity.getUser(id);
  }

  @Roles('ADMIN', 'OWNER')
  @Patch('users/:id/status')
  setStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.identity.setUserStatus(id, status);
  }

  /** Admin: generate a one-time claim link for an existing resident. */
  @Roles('ADMIN', 'OWNER')
  @Post('users/:id/claim-token')
  generateClaimToken(@Param('id') id: string) {
    return this.identity.generateClaimToken(id);
  }

  /** Admin: set/reset a user's PIN directly. */
  @Roles('ADMIN', 'OWNER')
  @Post('users/:id/reset-pin')
  adminSetPin(@Param('id') id: string, @Body('pin') pin: string) {
    return this.identity.adminSetPin(id, pin);
  }

  @Roles('ADMIN', 'OWNER')
  @Get('users/:id/sessions')
  listSessions(@Param('id') id: string) {
    return this.identity.listSessions(id);
  }

  @Roles('OWNER')
  @Post('admin-module-permissions')
  grantModulePermission(@Body() dto: GrantModulePermissionDto) {
    return this.identity.grantModulePermission(dto);
  }

  @Roles('OWNER')
  @Delete('admin-module-permissions')
  revokeModulePermission(@Body('admin_user_id') adminUserId: string, @Body('module') module: string) {
    return this.identity.revokeModulePermission(adminUserId, module);
  }

  @Roles('OWNER')
  @Get('admin-module-permissions')
  listModulePermissions(@Query('admin_user_id') adminUserId?: string) {
    return this.identity.listModulePermissions(adminUserId);
  }
}
