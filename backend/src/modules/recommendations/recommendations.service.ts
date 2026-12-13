import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData, PaginatedResult } from '../../common/interfaces';
import { createPaginatedResponse } from '../../common/utils/pagination.util';
import { PrismaService } from '../../database/prisma.service';
import {
  ActivityEventType,
  BuyerPreference,
  ListingState,
  Prisma,
} from '../../generated/prisma/client';
import {
  formatListingResponse,
  LISTING_INCLUDE,
  ListingResponse,
} from '../listings/listing-response.helper';
import { RateRecommendationDto, RecommendationQueryDto } from './dto';

export interface RecommendedListingResponse extends ListingResponse {
  score: number;
  matchReasons: string[];
  userRating: boolean | null;
}

interface BuyerSignalsContext {
  preference: BuyerPreference | null;
  typeAffinity: Map<string, number>;
  locationAffinity: Map<string, number>;
  ratingByListingId: Map<string, boolean>;
}

const ACTIVITY_WEIGHTS: Record<ActivityEventType, number> = {
  SAVE: 3,
  VIEW: 1,
  UNSAVE: -2,
};

@Injectable()
export class RecommendationsService {
  constructor(private readonly prisma: PrismaService) {}

  async getRecommendations(
    query: RecommendationQueryDto,
    user?: ActiveUserData,
  ): Promise<PaginatedResult<RecommendedListingResponse>> {
    if (user && user.role !== Role.BUYER && user.role !== Role.ADMIN) {
      throw new ForbiddenException(
        'Recommendations are only available to buyers and public visitors',
      );
    }

    const {
      page = 1,
      limit = 10,
      preferredCity,
      propertyType,
      maxBudget,
    } = query;

    const where: Prisma.ListingWhereInput = {
      deletedAt: null,
      state: ListingState.APPROVED,
      ...(propertyType && { propertyType }),
      ...(maxBudget !== undefined && { totalPrice: { lte: maxBudget } }),
      ...(preferredCity && {
        OR: [
          { city: { contains: preferredCity, mode: 'insensitive' } },
          { subCity: { contains: preferredCity, mode: 'insensitive' } },
        ],
      }),
    };

    const [candidates, buyerContext] = await Promise.all([
      this.prisma.listing.findMany({
        where,
        include: {
          ...LISTING_INCLUDE,
          _count: {
            select: {
              savedBy: true,
              activityEvents: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
      user?.role === Role.BUYER
        ? this.loadBuyerContext(user.id)
        : Promise.resolve(null),
    ]);

    const scored = candidates.map((listing) => {
      const formatted = formatListingResponse(listing);
      const { score, matchReasons, userRating } = this.scoreListing(
        formatted,
        listing._count,
        buyerContext,
      );

      return {
        ...formatted,
        score,
        matchReasons,
        userRating,
      };
    });

    scored.sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return b.createdAt.getTime() - a.createdAt.getTime();
    });

    const total = scored.length;
    const offset = (page - 1) * limit;
    const items = scored.slice(offset, offset + limit);

    return createPaginatedResponse(items, total, page, limit);
  }

  async rateRecommendation(
    listingId: string,
    buyerId: string,
    dto: RateRecommendationDto,
  ) {
    const listing = await this.prisma.listing.findFirst({
      where: {
        id: listingId,
        deletedAt: null,
        state: ListingState.APPROVED,
      },
      select: { id: true },
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    const rating = await this.prisma.recommendationRating.upsert({
      where: {
        buyerId_listingId: { buyerId, listingId },
      },
      create: {
        buyerId,
        listingId,
        relevant: dto.relevant,
      },
      update: {
        relevant: dto.relevant,
        ratedAt: new Date(),
      },
    });

    return {
      listingId: rating.listingId,
      relevant: rating.relevant,
      ratedAt: rating.ratedAt,
    };
  }

  private async loadBuyerContext(
    buyerId: string,
  ): Promise<BuyerSignalsContext> {
    const [preference, events, ratings] = await Promise.all([
      this.prisma.buyerPreference.findUnique({ where: { buyerId } }),
      this.prisma.activityEvent.findMany({
        where: { buyerId },
        orderBy: { occurredAt: 'desc' },
        take: 100,
        select: {
          eventType: true,
          listing: {
            select: {
              propertyType: true,
              city: true,
              subCity: true,
            },
          },
        },
      }),
      this.prisma.recommendationRating.findMany({
        where: { buyerId },
        select: {
          listingId: true,
          relevant: true,
          listing: {
            select: {
              propertyType: true,
              subCity: true,
            },
          },
        },
      }),
    ]);

    const typeAffinity = new Map<string, number>();
    const locationAffinity = new Map<string, number>();
    const ratingByListingId = new Map<string, boolean>();

    for (const event of events) {
      const weight = ACTIVITY_WEIGHTS[event.eventType] ?? 0;
      const typeKey = event.listing.propertyType;
      const locKey = event.listing.subCity.toLowerCase();
      typeAffinity.set(typeKey, (typeAffinity.get(typeKey) ?? 0) + weight);
      locationAffinity.set(
        locKey,
        (locationAffinity.get(locKey) ?? 0) + weight,
      );
    }

    for (const rating of ratings) {
      ratingByListingId.set(rating.listingId, rating.relevant);
      const delta = rating.relevant ? 2 : -1;
      const typeKey = rating.listing.propertyType;
      const locKey = rating.listing.subCity.toLowerCase();
      typeAffinity.set(typeKey, (typeAffinity.get(typeKey) ?? 0) + delta);
      locationAffinity.set(locKey, (locationAffinity.get(locKey) ?? 0) + delta);
    }

    return {
      preference,
      typeAffinity,
      locationAffinity,
      ratingByListingId,
    };
  }

  private scoreListing(
    listing: ListingResponse,
    counts: { savedBy: number; activityEvents: number },
    context: BuyerSignalsContext | null,
  ): { score: number; matchReasons: string[]; userRating: boolean | null } {
    const matchReasons: string[] = [];
    let score = 0;

    // Popularity + recency baseline (also serves as Trending fallback)
    const popularityBoost = Math.min(
      10,
      counts.savedBy * 2 + counts.activityEvents * 0.5,
    );
    const ageDays = Math.max(
      0,
      (Date.now() - listing.createdAt.getTime()) / (1000 * 60 * 60 * 24),
    );
    const recencyBoost = Math.max(0, 5 - ageDays * 0.15);
    score += popularityBoost + recencyBoost;
    if (popularityBoost >= 4) {
      matchReasons.push('Trending property');
    }

    if (!context) {
      return {
        score: Math.round(score * 100) / 100,
        matchReasons,
        userRating: null,
      };
    }

    const { preference, typeAffinity, locationAffinity, ratingByListingId } =
      context;

    if (preference) {
      score += this.scorePreferenceMatch(listing, preference, matchReasons);
    }

    const behavioralAffinity =
      (typeAffinity.get(listing.propertyType) ?? 0) +
      (locationAffinity.get(listing.subCity.toLowerCase()) ?? 0);

    if (behavioralAffinity > 0) {
      score += Math.min(15, behavioralAffinity);
      matchReasons.push('Matches your browsing history');
    }

    const userRating = ratingByListingId.get(listing.id) ?? null;
    if (userRating === true) {
      score += 10;
      matchReasons.push('Rated relevant');
    } else if (userRating === false) {
      score -= 100;
    }

    return {
      score: Math.round(score * 100) / 100,
      matchReasons,
      userRating,
    };
  }

  private scorePreferenceMatch(
    listing: ListingResponse,
    preference: BuyerPreference,
    matchReasons: string[],
  ): number {
    let points = 0;

    const budgetMin = preference.budgetMin?.toNumber();
    const budgetMax = preference.budgetMax?.toNumber();
    if (budgetMin !== undefined || budgetMax !== undefined) {
      const aboveMin =
        budgetMin === undefined || listing.totalPrice >= budgetMin;
      const belowMax =
        budgetMax === undefined || listing.totalPrice <= budgetMax;
      if (aboveMin && belowMax) {
        points += 30;
        matchReasons.push('Within budget');
      } else if (
        aboveMin &&
        budgetMax !== undefined &&
        listing.totalPrice <= budgetMax * 1.15
      ) {
        points += 12;
      }
    }

    if (preference.locations.length > 0) {
      const cityLower = listing.city.toLowerCase();
      const subCityLower = listing.subCity.toLowerCase();
      const locationMatches = preference.locations.some((loc) => {
        const needle = loc.trim().toLowerCase();
        return (
          needle.length > 0 &&
          (cityLower.includes(needle) || subCityLower.includes(needle))
        );
      });
      if (locationMatches) {
        points += 25;
        matchReasons.push('Preferred location');
      }
    }

    if (
      preference.propertyTypes.length > 0 &&
      preference.propertyTypes.includes(listing.propertyType)
    ) {
      points += 20;
      matchReasons.push('Preferred property type');
    }

    if (preference.bedrooms !== null && preference.bedrooms !== undefined) {
      if (listing.bedrooms === preference.bedrooms) {
        points += 15;
        matchReasons.push('Matches bedroom count');
      } else if (listing.bedrooms > preference.bedrooms) {
        points += 10;
        matchReasons.push('Meets minimum bedrooms');
      }
    }

    const sizeMin = preference.sizeMin?.toNumber();
    const sizeMax = preference.sizeMax?.toNumber();
    if (sizeMin !== undefined || sizeMax !== undefined) {
      const aboveMin = sizeMin === undefined || listing.sizeM2 >= sizeMin;
      const belowMax = sizeMax === undefined || listing.sizeM2 <= sizeMax;
      if (aboveMin && belowMax) {
        points += 10;
        matchReasons.push('Within preferred size');
      }
    }

    return points;
  }
}
