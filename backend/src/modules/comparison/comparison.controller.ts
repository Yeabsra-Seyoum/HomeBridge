import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ComparisonService } from './comparison.service';
import { CompareListingsDto } from './dto';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Comparison')
@Controller('comparison')
export class ComparisonController {
  constructor(private readonly comparisonService: ComparisonService) {}

  @Public()
  @Post()
  @ApiOperation({ summary: 'Compare side-by-side multiple property listings' })
  compare(@Body() compareListingsDto: CompareListingsDto) {
    return this.comparisonService.compare(compareListingsDto);
  }
}
