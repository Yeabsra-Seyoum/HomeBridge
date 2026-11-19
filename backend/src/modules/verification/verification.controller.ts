import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { VerificationService } from './verification.service';
import { SubmitVerificationDto, ReviewVerificationDto } from './dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData } from '../../common/interfaces';

@ApiTags('Verification')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('verification')
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) {}

  @Post('submit')
  @ApiOperation({
    summary: 'Submit identity or company credentials for verification',
  })
  submit(
    @Body() submitVerificationDto: SubmitVerificationDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.verificationService.submit(submitVerificationDto, user);
  }

  @Get('status')
  @ApiOperation({ summary: 'Get current user verification status' })
  getStatus(@CurrentUser() user: ActiveUserData) {
    return this.verificationService.getStatus(user);
  }

  @Patch(':id/review')
  @Roles(Role.SYSTEM_ADMIN)
  @ApiOperation({
    summary: 'Approve or reject verification request (Admin only)',
  })
  review(
    @Param('id') id: string,
    @Body() reviewDto: ReviewVerificationDto,
    @CurrentUser() reviewer: ActiveUserData,
  ) {
    return this.verificationService.review(id, reviewDto, reviewer);
  }
}
