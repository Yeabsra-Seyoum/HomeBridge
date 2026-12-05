import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RecommendationsService } from './recommendations.service';
import { RecommendationQueryDto } from './dto';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ActiveUserData } from '../../common/interfaces';

@ApiTags('Recommendations')
@Controller('recommendations')
export class RecommendationsController {
  constructor(
    private readonly recommendationsService: RecommendationsService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'Get personalized or trending property recommendations',
  })
  getRecommendations(
    @Query() query: RecommendationQueryDto,
    @CurrentUser() user?: ActiveUserData,
  ) {
    return this.recommendationsService.getRecommendations(query, user);
  }
}
