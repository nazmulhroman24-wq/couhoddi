export type Property = {
  id: string
  title: string
  price: number
  district: string
  upazila: string
  mouza: string
  sizeShatak: number
  owner: string
  possession: string
  landType: string
  images: string[]
  verified: boolean
  mapsLink?: string
  description?: string
  createdAt?: string
}

export const DISTRICTS: Record<string, string[]> = {
  Dhaka: ['Savar', 'Keraniganj', 'Dhamrai', 'Nawabganj'],
  Gazipur: ['Kaliakair', 'Sreepur', 'Kapasia'],
  Sylhet: ['Jaintiapur', 'Golapganj', 'Companiganj'],
  Chattogram: ['Sitakunda', 'Patiya', 'Hathazari'],
  Narayanganj: ['Rupganj', 'Sonargaon', 'Araihazar'],
}

/** Divisions supported by the platform, mapped to their districts. */
export const DIVISIONS: Record<string, string[]> = {
  Dhaka: ['Dhaka', 'Gazipur', 'Narayanganj'],
  Sylhet: ['Sylhet'],
  Chattogram: ['Chattogram'],
}

/** Returns the division a district belongs to, or '' when unknown. */
export function getDivisionForDistrict(district: string): string {
  for (const [division, districts] of Object.entries(DIVISIONS)) {
    if (districts.includes(district)) return division
  }
  return ''
}

export const PRICE_RANGES = [
  { label: 'Under 10 Lakh', value: '0-1000000' },
  { label: '10 – 30 Lakh', value: '1000000-3000000' },
  { label: '30 – 75 Lakh', value: '3000000-7500000' },
  { label: 'Above 75 Lakh', value: '7500000-999999999' },
]

export const SIZE_RANGES = [
  { label: 'Up to 5 Shatak', value: '0-5' },
  { label: '5 – 20 Shatak', value: '5-20' },
  { label: '20 – 100 Shatak', value: '20-100' },
  { label: 'Above 1 Acre', value: '100-100000' },
]
