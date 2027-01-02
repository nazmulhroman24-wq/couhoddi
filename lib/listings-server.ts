import type { ListingSort, Property } from '@/lib/data'
import { DISTRICTS, DIVISIONS, getDivisionForDistrict } from '@/lib/data'
import { getAdminDb, isFirebaseAdminConfigured } from '@/lib/firebase-admin'
import { listingToProperty } from '@/lib/listing-mapper'
import type { ListingDoc } from '@/lib/types'
import { DISTRICT_LABELS_BN, DIVISION_LABELS_BN, UPAZILA_LABELS_BN } from '@/lib/locale'
import type { Query } from 'firebase-admin/firestore'

export type ServerListingResult =
  | { status: 'found'; property: Property }
  | { status: 'not_found' }
  | { status: 'unavailable' }

export const LISTINGS_PAGE_SIZE = 12

/**
 * Upper bound for docs fetched per query. Firestore has no full-text search, so
 * keyword matching, sorting and paging happen in memory over the location-filtered
 * result set. The cap keeps a single request bounded; if the catalogue grows far
 * beyond this, add composite indexes (status + district/upazila/mouza + createdAt/price)
 * and move ordering/paging into the Firestore query.
 */
const MAX_FETCH = 500

/** Firestore `in` filters accept at most 10 values per query. */
const IN_CHUNK_SIZE = 10

export type ListingSearchParams = {
  division?: string
  district?: string
  upazila?: string
  mouza?: string
  query?: string
  /** Raw sort value (validated by normalizeListingSearch). */
  sort?: string
  page?: number
  pageSize?: number
}

export type NormalizedListingSearch = {
  division: string
  district: string
  upazila: string
  mouza: string
  query: string
  sort: ListingSort
  page: number
  pageSize: number
}

export type ListingSearchResult = {
  listings: Property[]
  total: number
  page: number
  pageSize: number
  pageCount: number
  /** Distinct mouza names for the selected upazila (empty unless an upazila is chosen). */
  mouzaOptions: string[]
}

/**
 * Strips any legacy private fields before constructing the public view-model,
 * ensuring ownerPhone, ownerNid, dagNo, khatianNo, and docPaths are never leaked
 * in Server Component HTML or metadata.
 */
function toPublicListingDoc(id: string, raw: Record<string, unknown>): ListingDoc {
  return {
    id,
    title: typeof raw.title === 'string' ? raw.title : '',
    ownerName: typeof raw.ownerName === 'string' ? raw.ownerName : '',
    possession: typeof raw.possession === 'string' ? raw.possession : '',
    landType: typeof raw.landType === 'string' ? raw.landType : '',
    price: typeof raw.price === 'number' ? raw.price : 0,
    size: typeof raw.size === 'number' ? raw.size : 0,
    sizeUnit: raw.sizeUnit === 'acre' ? 'acre' : 'shatak',
    district: typeof raw.district === 'string' ? raw.district : '',
    upazila: typeof raw.upazila === 'string' ? raw.upazila : '',
    mouza: typeof raw.mouza === 'string' ? raw.mouza : '',
    mapsLink: typeof raw.mapsLink === 'string' ? raw.mapsLink : '',
    description: typeof raw.description === 'string' ? raw.description : '',
    images: Array.isArray(raw.images)
      ? raw.images.filter((item): item is string => typeof item === 'string')
      : [],
    docCount: typeof raw.docCount === 'number' ? raw.docCount : 0,
    status:
      raw.status === 'approved' || raw.status === 'rejected' || raw.status === 'pending'
        ? raw.status
        : 'pending',
    submittedBy: typeof raw.submittedBy === 'string' ? raw.submittedBy : '',
    createdAt:
      raw.createdAt && typeof (raw.createdAt as { toDate?: () => Date }).toDate === 'function'
        ? (raw.createdAt as { toDate: () => Date }).toDate().toISOString()
        : typeof raw.createdAt === 'string'
          ? raw.createdAt
          : '',
  }
}

function firstString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/** Finds the district that owns an upazila (upazila names are unique in our dataset). */
function findDistrictForUpazila(upazila: string): string | undefined {
  for (const [district, upazilas] of Object.entries(DISTRICTS)) {
    if (upazilas.includes(upazila)) return district
  }
  return undefined
}

/**
 * Validates and normalises raw URL/search params into a canonical shape.
 * Unknown values are dropped so the UI never shows a filter that is not applied.
 */
export function normalizeListingSearch(raw: ListingSearchParams = {}): NormalizedListingSearch {
  let division = firstString(raw.division)
  let district = firstString(raw.district)
  let upazila = firstString(raw.upazila)
  let mouza = firstString(raw.mouza).slice(0, 80)
  const query = firstString(raw.query).slice(0, 80)

  if (division && !(division in DIVISIONS)) division = ''
  if (district && !(district in DISTRICTS)) district = ''

  // Derive a missing district from the upazila, or drop an upazila that does not belong.
  if (upazila) {
    if (!district) {
      district = findDistrictForUpazila(upazila) ?? ''
    }
    if (!district || !(DISTRICTS[district] ?? []).includes(upazila)) upazila = ''
  }
  if (district && division && !(DIVISIONS[division] ?? []).includes(district)) {
    division = ''
  }
  if (mouza && !upazila) mouza = ''

  const rawSort = firstString(raw.sort)
  const sort: ListingSort =
    rawSort === 'price-asc' || rawSort === 'price-desc' ? rawSort : 'newest'

  const rawPage = Number(raw.page)
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1

  const rawPageSize = Number(raw.pageSize)
  const pageSize =
    Number.isFinite(rawPageSize) && rawPageSize >= 1
      ? Math.min(Math.floor(rawPageSize), MAX_FETCH)
      : LISTINGS_PAGE_SIZE

  return { division, district, upazila, mouza, query, sort, page, pageSize }
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}

/**
 * Districts to constrain the query with (null = no district constraint).
 * An empty array means the filter combination can never match anything.
 */
function resolveDistricts(f: NormalizedListingSearch): string[] | null {
  if (f.district) return [f.district]
  if (f.division) return DIVISIONS[f.division] ?? []
  return null
}

/** Runs an equality-filtered query (no orderBy → no composite index required). */
async function fetchLocationFiltered(
  f: NormalizedListingSearch,
  max: number,
): Promise<Property[]> {
  const db = getAdminDb()
  const districts = resolveDistricts(f)
  if (districts && districts.length === 0) return []

  const groups = districts ? chunk(districts, IN_CHUNK_SIZE) : [null]
  const results: Property[] = []
  const seen = new Set<string>()

  for (const group of groups) {
    let q: Query = db.collection('listings').where('status', '==', 'approved')
    if (group) q = q.where('district', 'in', group)
    if (f.upazila) q = q.where('upazila', '==', f.upazila)
    if (f.mouza) q = q.where('mouza', '==', f.mouza)

    const snap = await q.limit(max).get()
    for (const doc of snap.docs) {
      if (seen.has(doc.id)) continue
      seen.add(doc.id)
      results.push(listingToProperty(toPublicListingDoc(doc.id, doc.data())))
    }
  }

  return results
}

/** Keyword matching over the same fields the old client-side filter used. */
function matchesQuery(property: Property, keyword: string): boolean {
  const division = getDivisionForDistrict(property.district)
  const haystacks = [
    property.title,
    property.mouza,
    property.upazila,
    property.district,
    UPAZILA_LABELS_BN[property.upazila] ?? '',
    DISTRICT_LABELS_BN[property.district] ?? '',
    DIVISION_LABELS_BN[division] ?? '',
  ]
  return haystacks.some((value) => value.toLowerCase().includes(keyword))
}

function sortListings(list: Property[], sort: ListingSort): Property[] {
  const copy = [...list]
  if (sort === 'price-asc') return copy.sort((a, b) => a.price - b.price)
  if (sort === 'price-desc') return copy.sort((a, b) => b.price - a.price)
  return copy.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
}

/** Distinct mouza names available under the selected location filters. */
async function fetchMouzaOptions(f: NormalizedListingSearch): Promise<string[]> {
  if (!f.upazila) return []
  const db = getAdminDb()
  const districts = resolveDistricts(f)
  if (districts && districts.length === 0) return []

  const groups = districts ? chunk(districts, IN_CHUNK_SIZE) : [null]
  const names = new Set<string>()

  for (const group of groups) {
    let q: Query = db.collection('listings').where('status', '==', 'approved')
    if (group) q = q.where('district', 'in', group)
    q = q.where('upazila', '==', f.upazila)
    const snap = await q.select('mouza').limit(MAX_FETCH).get()
    for (const doc of snap.docs) {
      const mouza = doc.get('mouza')
      if (typeof mouza === 'string' && mouza.trim()) names.add(mouza.trim())
    }
  }

  return Array.from(names).sort((a, b) => a.localeCompare(b, 'bn'))
}

/**
 * Server-side search / filter / sort / paginate over approved listings.
 * Always returns the public view-model (private fields stripped).
 */
export async function searchApprovedListingsServer(
  raw: ListingSearchParams = {},
): Promise<ListingSearchResult> {
  const f = normalizeListingSearch(raw)
  const empty: ListingSearchResult = {
    listings: [],
    total: 0,
    page: 1,
    pageSize: f.pageSize,
    pageCount: 0,
    mouzaOptions: [],
  }
  if (!isFirebaseAdminConfigured()) return empty

  try {
    let matched = await fetchLocationFiltered(f, MAX_FETCH)
    if (f.query) {
      const keyword = f.query.toLowerCase()
      matched = matched.filter((p) => matchesQuery(p, keyword))
    }
    matched = sortListings(matched, f.sort)

    const total = matched.length
    const pageCount = total === 0 ? 0 : Math.ceil(total / f.pageSize)
    const page = pageCount === 0 ? 1 : Math.min(f.page, pageCount)
    const start = (page - 1) * f.pageSize

    const mouzaOptions = await fetchMouzaOptions(f)

    return {
      listings: matched.slice(start, start + f.pageSize),
      total,
      page,
      pageSize: f.pageSize,
      pageCount,
      mouzaOptions,
    }
  } catch (err) {
    console.error('searchApprovedListingsServer error:', err)
    return empty
  }
}

export async function getApprovedListingByIdServer(id: string): Promise<ServerListingResult> {
  if (!id || !isFirebaseAdminConfigured()) {
    return { status: 'unavailable' }
  }

  try {
    const db = getAdminDb()
    const snap = await db.collection('listings').doc(id).get()
    if (!snap.exists) {
      return { status: 'not_found' }
    }
    const raw = snap.data()
    if (!raw || raw.status !== 'approved') {
      return { status: 'not_found' }
    }
    return {
      status: 'found',
      property: listingToProperty(toPublicListingDoc(snap.id, raw)),
    }
  } catch (err) {
    console.error('getApprovedListingByIdServer error:', err)
    return { status: 'unavailable' }
  }
}

/** All approved listings (used by the sitemap). */
export async function getApprovedListingsServer(): Promise<Property[]> {
  const result = await searchApprovedListingsServer({ page: 1, pageSize: MAX_FETCH })
  return result.listings
}
