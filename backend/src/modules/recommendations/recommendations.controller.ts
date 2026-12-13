import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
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
import { RateRecommendationDto, RecommendationQueryDto } from './dto';
import { RecommendationsService } from './recommendations.service';

@ApiTags('Recommendations')
@Controller('recommendations')
export class RecommendationsController {
  constructor(
    private readonly recommendationsService: RecommendationsService,
  ) {}

  @Public()
  @Get()
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get personalized (Buyer) or trending (Public) recommendations',
  })
  @ApiResponse({ status: 200, description: 'Ranked property recommendations' })
  getRecommendations(
    @Query() query: RecommendationQueryDto,
    @CurrentUser() user?: ActiveUserData,
  ) {
    return this.recommendationsService.getRecommendations(query, user);
  }

  @Post(':id/rating')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.BUYER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Rate recommendation relevance (Buyer feedback)' })
  @ApiResponse({ status: 200, description: 'Relevance feedback recorded' })
  @ApiResponse({ status: 404, description: 'Listing not found' })
  rateRecommendation(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RateRecommendationDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.recommendationsService.rateRecommendation(id, user.id, dto);
  }
}
