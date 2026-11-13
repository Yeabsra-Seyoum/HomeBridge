import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ContractsService } from './contracts.service';
import { CreateContractDto, UpdateContractDto } from './dto';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ActiveUserData } from '../../common/interfaces';

@ApiTags('Contracts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('contracts')
export class ContractsController {
  constructor(private readonly contractsService: ContractsService) {}

  @Post()
  @ApiOperation({ summary: 'Draft a new contract/agreement' })
  create(
    @Body() createContractDto: CreateContractDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.contractsService.create(createContractDto, user);
  }

  @Get()
  @ApiOperation({ summary: 'List contracts for current user/company' })
  findAll(
    @Query() paginationQuery: PaginationQueryDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.contractsService.findAll(paginationQuery, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get contract details by ID' })
  findOne(@Param('id') id: string, @CurrentUser() user: ActiveUserData) {
    return this.contractsService.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update contract status or details' })
  update(
    @Param('id') id: string,
    @Body() updateContractDto: UpdateContractDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.contractsService.update(id, updateContractDto, user);
  }
}
