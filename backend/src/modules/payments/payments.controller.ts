import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData } from '../../common/interfaces';
import {
  InitializePaymentDto,
  ListPaymentsQueryDto,
  PaymentWebhookDto,
  VerifyPaymentDto,
} from './dto';
import { PaymentsService } from './payments.service';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('initialize')
  @Roles(Role.BUYER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Initialize a deposit or escrow payment (ETB)' })
  @ApiResponse({ status: 201, description: 'Payment initialized' })
  initialize(
    @Body() dto: InitializePaymentDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.paymentsService.initialize(dto, user);
  }

  @Get()
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List transaction history scoped by user role' })
  findAll(
    @Query() query: ListPaymentsQueryDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.paymentsService.findAll(query, user);
  }

  @Public()
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Payment gateway webhook listener (validates HMAC signature & updates status)',
  })
  @ApiResponse({ status: 200, description: 'Webhook processed' })
  @ApiResponse({ status: 401, description: 'Invalid webhook signature' })
  webhook(
    @Body() dto: PaymentWebhookDto,
    @Headers('x-webhook-signature') signature: string | undefined,
    @Req() req: Request & { rawBody?: Buffer },
  ) {
    return this.paymentsService.handleWebhook(dto, signature, req.rawBody);
  }

  @Patch(':id/verify')
  @Roles(Role.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Manually verify a payment (Admin only)' })
  verifyManually(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: ActiveUserData,
    @Body() dto: VerifyPaymentDto,
  ) {
    return this.paymentsService.verifyManually(id, user.id, dto?.reason);
  }
}
