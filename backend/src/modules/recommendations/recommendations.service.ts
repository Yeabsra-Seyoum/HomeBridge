import { Injectable } from '@nestjs/common';
import { RecommendationQueryDto } from './dto';
import { ActiveUserData } from '../../common/interfaces';

@Injectable()
export class RecommendationsService {
  async getRecommendations(
    query: RecommendationQueryDto,
    user?: ActiveUserData,
  ) {
    return {
      recommendations: [],
      matchScoreCriteria: ['location', 'price', 'preferences'],
    };
  }
}
