'use server';

import { backendFetch } from '@/features/auth/server/backend';

export type ApprovedCompany = {
  id: string;
  legalName: string;
  address: string | null;
  activeListingsCount: number;
};

export type CompaniesResult =
  { ok: true; companies: ApprovedCompany[] } | { ok: false; message: string };

type CompaniesPage = { items: ApprovedCompany[] };

// The public company list only returns companies the admin approved, so an
// agent can never pick a pending or rejected one.
export async function listApprovedCompanies(): Promise<CompaniesResult> {
  const result = await backendFetch<CompaniesPage>('companies?limit=100');
  if (!result.ok) {
    return {
      ok: false,
      message:
        result.status === 0
          ? result.message
          : "We couldn't load the company list. Try again.",
    };
  }
  const companies = [...(result.data.items ?? [])].sort((a, b) =>
    a.legalName.localeCompare(b.legalName),
  );
  return { ok: true, companies };
}
