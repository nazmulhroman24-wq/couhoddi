/**
 * Server-safe locale/formatting helpers (no React, no 'use client').
 * Import this from Server Components (metadata, sitemap, etc.); client
 * components can keep importing the same helpers from `@/lib/i18n`, which
 * re-exports everything from here.
 */
import {
  DIVISION_LABELS_BN,
  DISTRICT_LABELS_BN,
  UPAZILA_LABELS_BN,
} from '@/lib/bd-locations'

export { DIVISION_LABELS_BN, DISTRICT_LABELS_BN, UPAZILA_LABELS_BN }

export type Lang = 'bn' | 'en'

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']

export function toBanglaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)])
}

export function localizeDigits(input: string | number, lang: Lang): string {
  return lang === 'bn' ? toBanglaDigits(input) : String(input)
}

const bdtFmt = new Intl.NumberFormat('en-IN')

export function formatBDTLoc(amount: number, lang: Lang): string {
  const formatted = bdtFmt.format(amount)
  return lang === 'bn' ? `৳ ${toBanglaDigits(formatted)}` : `BDT ${formatted}`
}

export function formatLakhLoc(amount: number, lang: Lang): string {
  if (amount >= 10000000) {
    const val = (amount / 10000000).toFixed(2).replace(/\.?0+$/, '')
    return lang === 'bn' ? `${toBanglaDigits(val)} কোটি টাকা` : `${val} Crore Taka`
  }
  const val = (amount / 100000).toFixed(1).replace(/\.0$/, '')
  return lang === 'bn' ? `${toBanglaDigits(val)} লাখ টাকা` : `${val} Lakh Taka`
}

export function formatSizeLoc(shatak: number, lang: Lang): string {
  if (shatak >= 100) {
    const val = (shatak / 100).toFixed(2).replace(/\.?0+$/, '')
    return lang === 'bn' ? `${toBanglaDigits(val)} একর` : `${val} Acre`
  }
  return lang === 'bn' ? `${toBanglaDigits(shatak)} শতাংশ` : `${shatak} Shatak`
}

export function formatBytesLoc(bytes: number, lang: Lang): string {
  if (bytes > 1024 * 1024) {
    const mb = (bytes / 1024 / 1024).toFixed(1)
    return lang === 'bn' ? `${toBanglaDigits(mb)} মেগাবাইট` : `${mb} MB`
  }
  const kb = Math.round(bytes / 1024)
  return lang === 'bn' ? `${toBanglaDigits(kb)} কিলোবাইট` : `${kb} KB`
}

export function formatDateLoc(dateStr: string, lang: Lang): string {
  const date = new Date(dateStr)
  if (lang === 'bn') {
    const formatted = new Intl.DateTimeFormat('bn-BD', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date)
    return formatted
  }
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function getDivisionLabel(division: string, lang: Lang) {
  return lang === 'bn' ? (DIVISION_LABELS_BN[division] ?? division) : division
}

export const PRICE_RANGE_LABELS_BN: Record<string, string> = {
  '0-1000000': '১০ লাখের নিচে',
  '1000000-3000000': '১০ – ৩০ লাখ',
  '3000000-7500000': '৩০ – ৭৫ লাখ',
  '7500000-999999999': '৭৫ লাখের বেশি',
}

export const SIZE_RANGE_LABELS_BN: Record<string, string> = {
  '0-5': '৫ শতাংশ পর্যন্ত',
  '5-20': '৫ – ২০ শতাংশ',
  '20-100': '২০ – ১০০ শতাংশ',
  '100-100000': '১ একরের বেশি',
}

export const POSSESSION_CODES = ['owner_occupied', 'immediate', 'rented', 'negotiation'] as const
export type PossessionCode = (typeof POSSESSION_CODES)[number]

const POSSESSION_LABELS: Record<Lang, Record<string, string>> = {
  bn: {
    owner_occupied: 'মালিকের নিজ দখলে',
    immediate: 'তাৎক্ষণিক হস্তান্তরযোগ্য',
    rented: 'ভাড়াটিয়া / লিজকৃত',
    negotiation: 'আলোচনা সাপেক্ষে',
  },
  en: {
    owner_occupied: 'Owner occupied',
    immediate: 'Immediate handover',
    rented: 'Rented / Leased',
    negotiation: 'Under negotiation',
  },
}

export function getPossessionLabel(code: string, lang: Lang) {
  return POSSESSION_LABELS[lang][code] ?? code
}

export function getDistrictLabel(district: string, lang: Lang) {
  return lang === 'bn' ? (DISTRICT_LABELS_BN[district] ?? district) : district
}

export function getUpazilaLabel(upazila: string, lang: Lang) {
  return lang === 'bn' ? (UPAZILA_LABELS_BN[upazila] ?? upazila) : upazila
}
