import { Injectable } from '@nestjs/common';
import { SubmitVerificationDto, ReviewVerificationDto } from './dto';
import { VerificationStatus } from '../../common/enums';
import { ActiveUserData } from '../../common/interfaces';

@Injectable()
export class VerificationService {
  async submit(
    submitVerificationDto: SubmitVerificationDto,
    user: ActiveUserData,
  ) {
    return {
      id: 'ver_' + Date.now(),
      userId: user.id,
      companyId: submitVerificationDto.companyId || user.companyId,
      type: submitVerificationDto.type,
      documentUrls: submitVerificationDto.documentUrls,
      status: VerificationStatus.PENDING,
      createdAt: new Date(),
    };
  }

  async getStatus(user: ActiveUserData) {
    return {
      userId: user.id,
      status: VerificationStatus.VERIFIED,
      verifiedAt: new Date(),
    };
  }

  async review(
    id: string,
    reviewDto: ReviewVerificationDto,
    reviewer: ActiveUserData,
  ) {
    return {
      id,
      status: reviewDto.status,
      rejectionReason: reviewDto.rejectionReason,
      reviewedBy: reviewer.id,
      reviewedAt: new Date(),
    };
  }
}
