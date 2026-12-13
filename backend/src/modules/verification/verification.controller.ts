import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData } from '../../common/interfaces';
import { SubmitVerificationDto } from './dto';
import { VerificationService } from './verification.service';

// JwtAuthGuard and RolesGuard are registered globally in AppModule.
// Admin decisions live under /admin/companies/:id/verify.
@ApiTags('Verification')
@ApiBearerAuth('JWT-auth')
@Controller('verification')
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) {}

  @Post('submit')
  @Roles(Role.COMPANY)
  @ApiOperation({
    summary: 'Submit (or resubmit) company legal credentials',
    description:
      'Upload the proof document first (POST /media/upload, category PROOF_DOC) and send its fileRef. ' +
      'Allowed while PENDING or after a rejection; puts the company back in the admin review queue.',
  })
  submit(
    @Body() dto: SubmitVerificationDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.verificationService.submit(dto, user);
  }

  @Get('status')
  @ApiOperation({
    summary: 'Check your verification status',
    description:
      'Companies see their admin decision; agents see their company approval. Buyers and admins are not verified.',
  })
  getStatus(@CurrentUser() user: ActiveUserData) {
    return this.verificationService.getStatus(user);
  }
}
