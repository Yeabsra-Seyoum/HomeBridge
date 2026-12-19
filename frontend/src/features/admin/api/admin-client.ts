/**
 * Client-side API helpers for the Admin feature.
 *
 * These functions run in the browser via useApiClient() (AuthProvider).
 * Server-side RSC loaders live in admin.ts.
 */

import type { ApiClient } from '@/lib/api-client';
import type { ApiResponse } from '@/types/api';
import type {
  AdminCompaniesQuery,
  AdminCompany,
  AdminListing,
  AdminListingsQuery,
  AdminMetrics,
  AdminUser,
  AdminUsersQuery,
  AuditLogEntry,
  AuditLogsQuery,
  DeactivateUserResult,
  MediaAssetDetail,
  PaginatedResult,
  ReviewListingPayload,
  VerificationState,
  VerifyCompanyPayload,
} from '../types/admin';

function cleanQuery(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function getAdminMetrics(
  api: ApiClient,
  signal?: AbortSignal,
): Promise<ApiResponse<AdminMetrics>> {
  return api.get<AdminMetrics>('/admin/metrics', { signal });
}

export async function listAdminCompanies(
  api: ApiClient,
  params: AdminCompaniesQuery = {},
  signal?: AbortSignal,
): Promise<ApiResponse<PaginatedResult<AdminCompany>>> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 10;
  const search = cleanQuery(params.search);
  const state = params.verificationState ?? 'PENDING';

  // The NestJS AdminCompaniesQueryDto restricts verificationState to enum
  // values PENDING | APPROVED | REJECTED, so 'ALL' queries all three and merges.
  if (state === 'ALL') {
    const states: VerificationState[] = ['PENDING', 'APPROVED', 'REJECTED'];
    const responses = await Promise.all(
      states.map((verificationState) =>
        api.get<PaginatedResult<AdminCompany>>('/admin/companies', {
          signal,
          query: { page: 1, limit: 100, verificationState, search },
        }),
      ),
    );
    const failed = responses.find((res) => !res.success);
    if (failed && !failed.success) return failed;
    const merged = responses
      .flatMap((res) => (res.success ? res.data.items : []))
      .sort(
        (a, b) =>
          new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime(),
      );
    const total = responses.reduce(
      (sum, res) => sum + (res.success ? res.data.total : 0),
      0,
    );
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const items = merged.slice(start, start + limit);
    return {
      success: true,
      data: {
        items,
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }

  return api.get<PaginatedResult<AdminCompany>>('/admin/companies', {
    signal,
    query: {
      page,
      limit,
      verificationState: state,
      search,
    },
  });
}

export function verifyCompany(
  api: ApiClient,
  companyId: string,
  payload: VerifyCompanyPayload,
): Promise<ApiResponse<AdminCompany>> {
  return api.patch<AdminCompany>(
    `/admin/companies/${companyId}/verify`,
    payload,
  );
}

export function listAdminListings(
  api: ApiClient,
  params: AdminListingsQuery = {},
  signal?: AbortSignal,
): Promise<ApiResponse<PaginatedResult<AdminListing>>> {
  return api.get<PaginatedResult<AdminListing>>('/admin/listings', {
    signal,
    query: {
      page: params.page ?? 1,
      limit: params.limit ?? 10,
      state: params.state ?? 'PENDING_REVIEW',
      companyId: cleanQuery(params.companyId),
      search: cleanQuery(params.search),
    },
  });
}

export function reviewListing(
  api: ApiClient,
  listingId: string,
  payload: ReviewListingPayload,
): Promise<ApiResponse<AdminListing>> {
  return api.patch<AdminListing>(
    `/admin/listings/${listingId}/review`,
    payload,
  );
}

export function listAdminUsers(
  api: ApiClient,
  params: AdminUsersQuery = {},
  signal?: AbortSignal,
): Promise<ApiResponse<PaginatedResult<AdminUser>>> {
  const role =
    params.role && params.role !== 'ALL' ? params.role : undefined;
  return api.get<PaginatedResult<AdminUser>>('/users', {
    signal,
    query: {
      page: params.page ?? 1,
      limit: params.limit ?? 10,
      role,
      search: cleanQuery(params.search),
      sortBy: params.sortBy ?? 'createdAt',
      sortOrder: params.sortOrder ?? 'DESC',
    },
  });
}

export function deactivateUser(
  api: ApiClient,
  userId: string,
): Promise<ApiResponse<DeactivateUserResult>> {
  return api.del<DeactivateUserResult>(`/users/${userId}`);
}

export function listAuditLogs(
  api: ApiClient,
  params: AuditLogsQuery = {},
  signal?: AbortSignal,
): Promise<ApiResponse<PaginatedResult<AuditLogEntry>>> {
  return api.get<PaginatedResult<AuditLogEntry>>('/admin/audit-logs', {
    signal,
    query: {
      page: params.page ?? 1,
      limit: params.limit ?? 10,
      entityType: cleanQuery(params.entityType),
      entityId: cleanQuery(params.entityId),
      actorId: cleanQuery(params.actorId),
      action: cleanQuery(params.action),
      fromDate: cleanQuery(params.fromDate),
      toDate: cleanQuery(params.toDate),
    },
  });
}

export function getMediaAsset(
  api: ApiClient,
  mediaId: string,
  signal?: AbortSignal,
): Promise<ApiResponse<MediaAssetDetail>> {
  return api.get<MediaAssetDetail>(`/media/${mediaId}`, { signal });
}
