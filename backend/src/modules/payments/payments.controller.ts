import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ActiveUserData } from '../../common/interfaces';

@ApiTags('Payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @ApiOperation({ summary: 'Process an escrow or booking payment' })
  create(
    @Body() createPaymentDto: CreatePaymentDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.paymentsService.processPayment(createPaymentDto, user);
  }

  @Get()
  @ApiOperation({ summary: 'List user transaction history' })
  findAll(
    @Query() paginationQuery: PaginationQueryDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.paymentsService.findAll(paginationQuery, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get payment transaction receipt by ID' })
  findOne(@Param('id') id: string, @CurrentUser() user: ActiveUserData) {
    return this.paymentsService.findOne(id, user);
  }
}
