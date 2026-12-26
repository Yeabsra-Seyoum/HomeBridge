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
  Prisma,
  PropertyType,
} from '../../generated/prisma/client';
import {
  formatListingResponse,
  LISTING_INCLUDE,
  ListingResponse,
} from '../listings/listing-response.helper';
import { PUBLISHED_LISTING_WHERE } from '../listings/published-listing';
import { RateRecommendationDto, RecommendationQueryDto } from './dto';

export interface RecommendedListingResponse extends ListingResponse {
  score: number;
  matchReasons: string[];
  userRating: boolean | null;
}

/** A listing the buyer viewed or saved, and the points it gives to others. */
interface ActivitySignal {
  propertyType: PropertyType;
  subCity: string;
  points: number;
}

interface BuyerSignalsContext {
  preference: BuyerPreference | null;
  activity: ActivitySignal[];
  ratingByListingId: Map<string, boolean>;
}

const VIEW_POINTS = 1;
const SAVE_POINTS = 3;
const MAX_ACTIVITY_POINTS = 15;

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
      ...PUBLISHED_LISTING_WHERE,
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
        include: LISTING_INCLUDE,
      }),
      user?.role === Role.BUYER
        ? this.loadBuyerContext(user.id)
        : Promise.resolve(null),
    ]);

    const scored = candidates.map((listing) => {
      const formatted = formatListingResponse(listing);
      const { score, matchReasons, userRating } = this.scoreListing(
        formatted,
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
      return publishedAt(b) - publishedAt(a);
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
        ...PUBLISHED_LISTING_WHERE,
        id: listingId,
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
    const listing = { select: { propertyType: true, subCity: true } };
    const [preference, views, saves, ratings] = await Promise.all([
      this.prisma.buyerPreference.findUnique({ where: { buyerId } }),
      this.prisma.activityEvent.findMany({
        where: { buyerId, eventType: ActivityEventType.VIEW },
        select: { listing },
      }),
      // Only current saves count, so an unsave cancels its save
      this.prisma.savedListing.findMany({
        where: { buyerId },
        select: { listing },
      }),
      this.prisma.recommendationRating.findMany({
        where: { buyerId },
        select: { listingId: true, relevant: true },
      }),
    ]);

    return {
      preference,
      activity: [
        ...views.map((view) => ({ ...view.listing, points: VIEW_POINTS })),
        ...saves.map((save) => ({ ...save.listing, points: SAVE_POINTS })),
      ],
      ratingByListingId: new Map(
        ratings.map((rating) => [rating.listingId, rating.relevant]),
      ),
    };
  }

  /**
   * Scores a listing as defined in SDD 7.6. Without buyer context every
   * score is 0, so the newest listings come first. Relevance ratings are
   * returned but never change the score: they only measure relevance.
   */
  private scoreListing(
    listing: ListingResponse,
    context: BuyerSignalsContext | null,
  ): { score: number; matchReasons: string[]; userRating: boolean | null } {
    const matchReasons: string[] = [];
    if (!context) {
      return { score: 0, matchReasons, userRating: null };
    }

    let score = context.preference
      ? this.scorePreferenceMatch(listing, context.preference, matchReasons)
      : 0;

    const subCity = listing.subCity.toLowerCase();
    const activityPoints = context.activity
      .filter(
        (signal) =>
          signal.propertyType === listing.propertyType ||
          signal.subCity.toLowerCase() === subCity,
      )
      .reduce((sum, signal) => sum + signal.points, 0);
    if (activityPoints > 0) {
      score += Math.min(MAX_ACTIVITY_POINTS, activityPoints);
      matchReasons.push('Matches your browsing history');
    }

    return {
      score,
      matchReasons,
      userRating: context.ratingByListingId.get(listing.id) ?? null,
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

/** A listing is published when the admin approves it. */
function publishedAt(listing: ListingResponse): number {
  return (listing.reviewedAt ?? listing.createdAt).getTime();
}
