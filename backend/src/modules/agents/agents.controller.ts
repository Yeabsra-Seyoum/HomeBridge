import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData } from '../../common/interfaces';
import { AgentsService } from './agents.service';
import {
  ListAgentListingsQueryDto,
  ListAgentsQueryDto,
  ListMyAgentContractsQueryDto,
  ListMyAgentListingsQueryDto,
} from './dto';

@ApiTags('Agents')
@Controller('agents')
export class AgentsController {
  constructor(private readonly agentsService: AgentsService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'List verified agents belonging to approved companies',
  })
  findAll(@Query() query: ListAgentsQueryDto) {
    return this.agentsService.listPublicAgents(query);
  }

  @Get('me')
  @Roles(Role.AGENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary:
      'Get own agent profile, verification state, affiliated company, and summary stats',
  })
  getMyAgent(@CurrentUser() user: ActiveUserData) {
    return this.agentsService.getMyAgent(user.id);
  }

  @Get('me/dashboard')
  @Roles(Role.AGENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary:
      'Get agent dashboard overview (verification state, stats, recent listings, conversations, contracts)',
  })
  getMyDashboard(@CurrentUser() user: ActiveUserData) {
    return this.agentsService.getMyDashboard(user.id);
  }

  @Get('me/listings')
  @Roles(Role.AGENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'List own authored property listings across all states',
  })
  listMyListings(
    @CurrentUser() user: ActiveUserData,
    @Query() query: ListMyAgentListingsQueryDto,
  ) {
    return this.agentsService.listMyListings(user.id, query);
  }

  @Get('me/contracts')
  @Roles(Role.AGENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'List contracts assigned to the authenticated agent',
  })
  listMyContracts(
    @CurrentUser() user: ActiveUserData,
    @Query() query: ListMyAgentContractsQueryDto,
  ) {
    return this.agentsService.listMyContracts(user.id, query);
  }

  @Get('me/conversations')
  @Roles(Role.AGENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'List buyer chat conversations for the authenticated agent',
  })
  listMyConversations(
    @CurrentUser() user: ActiveUserData,
    @Query() query: PaginationQueryDto,
  ) {
    return this.agentsService.listMyConversations(user.id, query);
  }

  @Public()
  @Get(':id')
  @ApiOperation({
    summary: 'Get public verified agent profile and active listings count',
  })
  @ApiResponse({ status: 404, description: 'Agent not found' })
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.agentsService.getPublicAgentProfile(id);
  }

  @Public()
  @Get(':id/listings')
  @ApiOperation({
    summary: 'List approved property listings for a verified agent',
  })
  @ApiResponse({ status: 404, description: 'Agent not found' })
  findListings(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query() query: ListAgentListingsQueryDto,
  ) {
    return this.agentsService.listAgentApprovedListings(id, query);
  }
}
