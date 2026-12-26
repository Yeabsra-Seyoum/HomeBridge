import type { ReadonlyURLSearchParams } from 'next/navigation';
import { parseFinishingLevel, parsePropertyType } from '../types/options.ts';
import type { ListingQueryDto } from '../types/query';

/** Clamp a number to [min, max], returning undefined if the input is not finite. */
function clampNum(raw: string | null, min: number, max: number): number | undefined {
  // A missing param means "no filter". Number(null) and Number('') are 0.
  if (raw === null || raw.trim() === '') return undefined;
  const n = Number(raw);
  if (!isFinite(n)) return undefined;
  return Math.max(min, Math.min(max, n));
}

/** Parse and validate URL search params into a ListingQueryDto.
 *  Invalid or missing values are silently dropped. */
export function paramsToQuery(params: ReadonlyURLSearchParams): ListingQueryDto {
  const q: ListingQueryDto = {};

  // ?type=buy|rent
  const type = params.get('type');
  if (type === 'buy' || type === 'rent') q.type = type;

  // ?q=Bole — also accept the legacy ?area= form.
  const area = params.get('q') ?? params.get('area') ?? undefined;
  if (area?.trim()) q.area = area.trim();

  // ?beds=2
  const beds = clampNum(params.get('beds'), 0, 10);
  if (beds !== undefined) q.beds = beds;

  // ?min=1000000 &max=20000000
  const min = clampNum(params.get('min'), 0, 1_000_000_000);
  if (min !== undefined) q.min = min;
  const max = clampNum(params.get('max'), 0, 1_000_000_000);
  if (max !== undefined) q.max = max;

  // ?ptype=Apartment
  const ptype = parsePropertyType(params.get('ptype'));
  if (ptype) q.ptype = ptype;

  // ?smin=80 &smax=200 (m²)
  const smin = clampNum(params.get('smin'), 0, 1_000_000);
  if (smin !== undefined) q.smin = smin;
  const smax = clampNum(params.get('smax'), 0, 1_000_000);
  if (smax !== undefined) q.smax = smax;

  // ?finish=FULLY_FINISHED
  const finish = parseFinishingLevel(params.get('finish'));
  if (finish) q.finish = finish;

  // ?must=parking,pool
  const must = params.get('must');
  if (must?.trim()) q.must = must.trim();

  // ?sort=recommended|newest|price_asc|price_desc|price_sqm
  const sort = params.get('sort');
  const validSorts = ['recommended', 'newest', 'price_asc', 'price_desc', 'price_sqm'];
  if (sort && validSorts.includes(sort)) q.sort = sort;

  // ?page=2  (clamped to >= 1; upper clamp happens after we know total pages)
  const page = clampNum(params.get('page'), 1, 9999);
  if (page !== undefined) q.page = page;

  // ?view=grid|map
  const view = params.get('view');
  if (view === 'grid' || view === 'map') q.view = view;

  return q;
}

/** Serialize a ListingQueryDto back into URLSearchParams.
 *  Undefined fields are omitted so URLs stay clean. */
export function queryToParams(q: ListingQueryDto): URLSearchParams {
  const p = new URLSearchParams();
  if (q.type)  p.set('type',  q.type);
  if (q.area)  p.set('q',  q.area);
  if (q.beds  !== undefined) p.set('beds', String(q.beds));
  if (q.min   !== undefined) p.set('min',  String(q.min));
  if (q.max   !== undefined) p.set('max',  String(q.max));
  if (q.ptype) p.set('ptype', q.ptype);
  if (q.smin  !== undefined) p.set('smin', String(q.smin));
  if (q.smax  !== undefined) p.set('smax', String(q.smax));
  if (q.finish) p.set('finish', q.finish);
  if (q.must)  p.set('must',  q.must);
  if (q.sort && q.sort !== 'recommended') p.set('sort', q.sort);
  if (q.page && q.page > 1) p.set('page', String(q.page));
  if (q.view && q.view !== 'grid') p.set('view', q.view);
  return p;
}

/** Build a URL string to /listings with the given query. */
export function listingsUrl(q: ListingQueryDto): string {
  const p = queryToParams(q);
  const qs = p.toString();
  return qs ? `/listings?${qs}` : '/listings';
}
