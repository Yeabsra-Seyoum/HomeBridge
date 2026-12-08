import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData } from '../../common/interfaces';
import { ContractsService } from './contracts.service';
import {
  CreateContractDto,
  ListContractsQueryDto,
  SignContractDto,
  UpdateContractDto,
} from './dto';

const uuid = new ParseUUIDPipe();

@ApiTags('Contracts')
@ApiBearerAuth('JWT-auth')
@Controller('contracts')
export class ContractsController {
  constructor(private readonly contractsService: ContractsService) {}

  @Post()
  @Roles(Role.AGENT, Role.COMPANY)
  @ApiOperation({ summary: 'Draft a reservation or purchase agreement' })
  @ApiResponse({ status: 201, description: 'Contract draft created' })
  create(@Body() dto: CreateContractDto, @CurrentUser() user: ActiveUserData) {
    return this.contractsService.create(dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'List contracts scoped to current user role' })
  findAll(
    @Query() query: ListContractsQueryDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.contractsService.findAll(query, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get contract details and signature status' })
  findOne(@Param('id', uuid) id: string, @CurrentUser() user: ActiveUserData) {
    return this.contractsService.findOne(id, user);
  }

  @Patch(':id')
  @Roles(Role.AGENT)
  @ApiOperation({ summary: 'Update draft contract terms (DRAFT state only)' })
  update(
    @Param('id', uuid) id: string,
    @Body() dto: UpdateContractDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.contractsService.update(id, dto, user);
  }

  @Post(':id/request-signatures')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.AGENT)
  @ApiOperation({
    summary: 'Publish contract for signatures (DRAFT -> AWAITING_SIGNATURES)',
  })
  requestSignatures(
    @Param('id', uuid) id: string,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.contractsService.requestSignatures(id, user);
  }

  @Post(':id/sign')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.BUYER, Role.AGENT)
  @ApiOperation({
    summary:
      'Submit digital signature; auto-generates signed PDF when both parties sign',
  })
  sign(
    @Param('id', uuid) id: string,
    @Body() dto: SignContractDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.contractsService.sign(id, dto, user);
  }

  @Get(':id/pdf')
  @ApiOperation({
    summary:
      'Download finalized signed PDF with SHA-256 integrity hash verification',
  })
  async downloadPdf(
    @Param('id', uuid) id: string,
    @CurrentUser() user: ActiveUserData,
    @Res() res: Response,
  ) {
    const { buffer, filename, pdfHash } =
      await this.contractsService.getSignedPdf(id, user);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': buffer.length.toString(),
      'X-Contract-Pdf-Hash': pdfHash,
    });
    res.send(buffer);
  }
}
