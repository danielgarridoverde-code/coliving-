import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { Request } from 'express';
import { Throttle } from '@nestjs/throttler';
import { IdentityService } from './identity.service';
import { CreateUserDto, GrantModulePermissionDto, LoginDto } from './dto/identity.dto';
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

  @Roles('ADMIN')
  @Post('users')
  createUser(@Body() dto: CreateUserDto) {
    return this.identity.createUser(dto);
  }

  @Roles('ADMIN')
  @Get('users')
  listUsers(@Query('role') role?: string) {
    return this.identity.listUsers(role);
  }

  /** ADMIN can view any user; RESIDENT/PROSPECT only their own (enforced in service). */
  @Roles('ADMIN', 'RESIDENT', 'PROSPECT')
  @Get('users/:id')
  getUser(@Param('id') id: string) {
    return this.identity.getUser(id);
  }

  @Roles('ADMIN')
  @Patch('users/:id/status')
  setStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.identity.setUserStatus(id, status);
  }

  @Roles('ADMIN')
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
