import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const BN_DIGITS = '০১২৩৪৫৬৭৮৯'
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'

/** Converts Bengali (০-৯) and Arabic-Indic (٠-٩) digits to ASCII 0-9. */
export function normalizeDigits(input: string): string {
  return input.replace(/[০-৯٠-٩]/g, (ch) => {
    const bn = BN_DIGITS.indexOf(ch)
    return String(bn >= 0 ? bn : AR_DIGITS.indexOf(ch))
  })
}
