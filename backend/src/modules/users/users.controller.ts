import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData } from '../../common/interfaces';
import {
  ListUsersQueryDto,
  UpdateProfileDto,
  UpsertPreferencesDto,
} from './dto';
import { UsersService } from './users.service';

// JwtAuthGuard and RolesGuard are registered globally in AppModule
@ApiTags('Users')
@ApiBearerAuth('JWT-auth')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get own user profile' })
  getMe(@CurrentUser() user: ActiveUserData) {
    return this.usersService.getProfile(user.id);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update own profile (fullName, phone)' })
  updateMe(@CurrentUser() user: ActiveUserData, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(user.id, dto);
  }

  @Get('me/preferences')
  @Roles(Role.BUYER)
  @ApiOperation({
    summary: 'Get buyer search preferences',
    description: 'Returns null in data when the buyer has not saved any yet.',
  })
  getPreferences(@CurrentUser() user: ActiveUserData) {
    return this.usersService.getPreferences(user.id);
  }

  @Put('me/preferences')
  @Roles(Role.BUYER)
  @ApiOperation({
    summary: 'Create or update buyer search preferences',
    description:
      'Omitted fields keep their current value. Send null to clear a value or [] to clear a list.',
  })
  upsertPreferences(
    @CurrentUser() user: ActiveUserData,
    @Body() dto: UpsertPreferencesDto,
  ) {
    return this.usersService.upsertPreferences(user.id, dto);
  }

  @Get()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'List platform users (Admin only)' })
  findAll(@Query() query: ListUsersQueryDto) {
    return this.usersService.findAll(query);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Deactivate (soft-delete) a user (Admin only)' })
  @ApiResponse({
    status: 404,
    description: 'User not found or already deactivated',
  })
  deactivate(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.usersService.deactivate(id, user.id);
  }
}
