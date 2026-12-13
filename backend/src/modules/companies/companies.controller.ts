import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData } from '../../common/interfaces';
import { CompaniesService } from './companies.service';
import {
  ListCompaniesQueryDto,
  ListCompanyAgentsQueryDto,
  ListCompanyListingsQueryDto,
  UpdateAgentStatusDto,
} from './dto';

@ApiTags('Companies')
@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List verified companies' })
  findAll(@Query() query: ListCompaniesQueryDto) {
    return this.companiesService.listPublicCompanies(query);
  }

  @Get('me')
  @Roles(Role.COMPANY)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get own agency verification state, registration, and team stats',
  })
  getMyCompany(@CurrentUser() user: ActiveUserData) {
    return this.companiesService.getMyCompany(user.id);
  }

  @Get('me/agents')
  @Roles(Role.COMPANY)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List own company agent roster' })
  listMyAgents(
    @CurrentUser() user: ActiveUserData,
    @Query() query: ListCompanyAgentsQueryDto,
  ) {
    return this.companiesService.listMyAgents(user.id, query);
  }

  @Patch('me/agents/:agentId/status')
  @Roles(Role.COMPANY)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Approve or reject an affiliated agent' })
  @ApiResponse({ status: 403, description: 'Agent belongs to another company' })
  @ApiResponse({ status: 404, description: 'Agent or company not found' })
  updateAgentStatus(
    @CurrentUser() user: ActiveUserData,
    @Param('agentId', new ParseUUIDPipe()) agentId: string,
    @Body() dto: UpdateAgentStatusDto,
  ) {
    return this.companiesService.updateAgentStatus(user.id, agentId, dto);
  }

  @Public()
  @Get(':id')
  @ApiOperation({
    summary: 'Get public verified company profile and active listings count',
  })
  @ApiResponse({ status: 404, description: 'Company not found' })
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.companiesService.getPublicCompanyProfile(id);
  }

  @Public()
  @Get(':id/listings')
  @ApiOperation({ summary: 'List approved property listings for a company' })
  @ApiResponse({ status: 404, description: 'Company not found' })
  findListings(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query() query: ListCompanyListingsQueryDto,
  ) {
    return this.companiesService.listCompanyApprovedListings(id, query);
  }
}
