import {
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData } from '../../common/interfaces';
import { PrismaService } from '../../database/prisma.service';
import {
  MediaCategory,
  Prisma,
  VerificationState,
} from '../../generated/prisma/client';
import { MediaService } from '../media/media.service';
import { SubmitVerificationDto } from './dto';

export interface VerificationStatusResponse {
  role: Role;
  /** False for buyers and admins, who are never verified. */
  verificationRequired: boolean;
  verificationState: VerificationState | null;
  decisionReason: string | null;
  decidedAt: Date | null;
  company?: {
    id: string;
    legalName: string;
    registrationNumber?: string;
    proofDocumentRef?: string;
    verificationState: VerificationState;
  };
}

@Injectable()
export class VerificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mediaService: MediaService,
  ) {}

  /**
   * A company whose review is still PENDING replaces its proof document and
   * registration number. Once decided it can't be resubmitted (OQ-04).
   */
  async submit(
    dto: SubmitVerificationDto,
    user: ActiveUserData,
  ): Promise<VerificationStatusResponse> {
    const company = await this.prisma.company.findUnique({
      where: { userId: user.id },
      select: { id: true, verificationState: true },
    });

    if (!company) {
      throw new ForbiddenException('No company profile found for this account');
    }
    if (company.verificationState !== VerificationState.PENDING) {
      throw new ConflictException(
        `Your company has already been decided (${company.verificationState})`,
      );
    }

    await this.mediaService.getOwnedAsset(
      dto.proofDocumentRef,
      user.id,
      MediaCategory.PROOF_DOC,
    );

    const taken = await this.prisma.company.findFirst({
      where: {
        registrationNumber: dto.registrationNumber,
        id: { not: company.id },
      },
      select: { id: true },
    });
    if (taken) {
      throw new ConflictException(
        'Company registration number is already registered',
      );
    }

    try {
      await this.prisma.$transaction(async (tx) => {
        // Guarded on PENDING, so a decision made just now isn't undone
        const { count } = await tx.company.updateMany({
          where: {
            id: company.id,
            verificationState: VerificationState.PENDING,
          },
          data: {
            proofDocumentRef: dto.proofDocumentRef,
            registrationNumber: dto.registrationNumber,
          },
        });
        if (count === 0) {
          throw new ConflictException('Your company was just decided');
        }

        await tx.auditLog.create({
          data: {
            entityType: 'Company',
            entityId: company.id,
            action: 'COMPANY_VERIFICATION_SUBMITTED',
            actorId: user.id,
            previousStatus: VerificationState.PENDING,
            newStatus: VerificationState.PENDING,
          },
        });
      });
    } catch (error) {
      // Two companies racing for the same registration number
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Company registration number is already registered',
        );
      }
      throw error;
    }

    return this.getStatus(user);
  }

  async getStatus(user: ActiveUserData): Promise<VerificationStatusResponse> {
    if (user.role === Role.COMPANY) {
      const company = await this.prisma.company.findUnique({
        where: { userId: user.id },
        select: {
          id: true,
          legalName: true,
          registrationNumber: true,
          proofDocumentRef: true,
          verificationState: true,
          decisionReason: true,
          decidedAt: true,
        },
      });
      if (!company) {
        throw new ForbiddenException(
          'No company profile found for this account',
        );
      }
      const { decisionReason, decidedAt, ...details } = company;
      return {
        role: user.role,
        verificationRequired: true,
        verificationState: company.verificationState,
        decisionReason,
        decidedAt,
        company: details,
      };
    }

    if (user.role === Role.AGENT) {
      // Agents are approved by their company, not by an admin
      const agent = await this.prisma.agent.findUnique({
        where: { userId: user.id },
        select: {
          verificationState: true,
          decisionReason: true,
          decidedAt: true,
          company: {
            select: { id: true, legalName: true, verificationState: true },
          },
        },
      });
      if (!agent) {
        throw new ForbiddenException('No agent profile found for this account');
      }
      return {
        role: user.role,
        verificationRequired: true,
        verificationState: agent.verificationState,
        decisionReason: agent.decisionReason,
        decidedAt: agent.decidedAt,
        company: agent.company,
      };
    }

    return {
      role: user.role,
      verificationRequired: false,
      verificationState: null,
      decisionReason: null,
      decidedAt: null,
    };
  }
}
