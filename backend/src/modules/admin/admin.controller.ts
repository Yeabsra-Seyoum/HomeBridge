import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData } from '../../common/interfaces';
import { ListingsService } from '../listings/listings.service';
import { AdminService } from './admin.service';
import {
  AdminCompaniesQueryDto,
  AdminListingsQueryDto,
  AuditLogQueryDto,
  ReviewListingDto,
  VerifyCompanyDto,
} from './dto';

const uuid = new ParseUUIDPipe();

// JwtAuthGuard and RolesGuard are registered globally in AppModule.
// Every decision below is written to the audit log.
@ApiTags('Admin')
@ApiBearerAuth('JWT-auth')
@Roles(Role.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly listingsService: ListingsService,
  ) {}

  @Get('companies')
  @ApiOperation({
    summary: 'List company verifications',
    description: 'Defaults to the PENDING queue, oldest submission first.',
  })
  listCompanies(@Query() query: AdminCompaniesQueryDto) {
    return this.adminService.listCompanies(query);
  }

  @Patch('companies/:id/verify')
  @ApiOperation({
    summary: 'Approve or reject a company',
    description:
      'A reason is required to reject. Approving lets the company publish listings and approve agents; rejecting an approved company revokes it.',
  })
  verifyCompany(
    @Param('id', uuid) id: string,
    @Body() dto: VerifyCompanyDto,
    @CurrentUser() admin: ActiveUserData,
  ) {
    return this.adminService.verifyCompany(id, dto, admin.id);
  }

  @Get('listings')
  @ApiOperation({
    summary: 'List properties awaiting review',
    description: 'Defaults to PENDING_REVIEW, oldest submission first.',
  })
  listListings(@Query() query: AdminListingsQueryDto) {
    return this.listingsService.findForModeration(query);
  }

  @Patch('listings/:id/review')
  @ApiOperation({
    summary: 'Approve or reject a listing',
    description:
      'Only PENDING_REVIEW listings. APPROVED goes live on the marketplace; REJECTED (with rejectionReason) goes back to the agent for revision.',
  })
  reviewListing(
    @Param('id', uuid) id: string,
    @Body() dto: ReviewListingDto,
    @CurrentUser() admin: ActiveUserData,
  ) {
    return this.listingsService.review(id, dto, admin.id);
  }

  @Get('audit-logs')
  @ApiOperation({
    summary: 'Audit trail',
    description:
      'Newest first. Read-only: entries can never be edited or deleted through the API.',
  })
  getAuditLogs(@Query() query: AuditLogQueryDto) {
    return this.adminService.getAuditLogs(query);
  }

  @Get('metrics')
  @ApiOperation({
    summary: 'Dashboard metrics',
    description:
      'User breakdown, company/agent verification, listing pipeline, contracts and transaction volume (per currency).',
  })
  getMetrics() {
    return this.adminService.getMetrics();
  }
}
