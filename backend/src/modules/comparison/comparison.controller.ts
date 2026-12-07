import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { ComparisonService } from './comparison.service';
import { CompareListingsDto } from './dto';

@ApiTags('Comparison')
@Controller('comparison')
export class ComparisonController {
  constructor(private readonly comparisonService: ComparisonService) {}

  @Public()
  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Side-by-side comparison matrix for 2 to 4 approved listings',
  })
  @ApiResponse({ status: 200, description: 'Structured comparison matrix' })
  @ApiResponse({
    status: 404,
    description: 'One or more listings not found or not approved',
  })
  compare(@Body() dto: CompareListingsDto) {
    return this.comparisonService.compare(dto);
  }
}
