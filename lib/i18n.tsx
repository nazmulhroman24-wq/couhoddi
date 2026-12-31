'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type Lang = 'bn' | 'en'

const STORAGE_KEY = 'couhoddi-lang'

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

export const DIVISION_LABELS_BN: Record<string, string> = {
  Dhaka: 'ঢাকা বিভাগ',
  Sylhet: 'সিলেট বিভাগ',
  Chattogram: 'চট্টগ্রাম বিভাগ',
}

export function getDivisionLabel(division: string, lang: Lang) {
  return lang === 'bn' ? (DIVISION_LABELS_BN[division] ?? division) : division
}

export const DISTRICT_LABELS_BN: Record<string, string> = {
  Dhaka: 'ঢাকা',
  Gazipur: 'গাজীপুর',
  Sylhet: 'সিলেট',
  Chattogram: 'চট্টগ্রাম',
  Narayanganj: 'নারায়ণগঞ্জ',
}

export const UPAZILA_LABELS_BN: Record<string, string> = {
  Savar: 'সাভার',
  Keraniganj: 'কেরানীগঞ্জ',
  Dhamrai: 'ধামরাই',
  Nawabganj: 'নবাবগঞ্জ',
  Kaliakair: 'কালিয়াকৈর',
  Sreepur: 'শ্রীপুর',
  Kapasia: 'কাপাসিয়া',
  Jaintiapur: 'জৈন্তাপুর',
  Golapganj: 'গোলাপগঞ্জ',
  Companiganj: 'কোম্পানীগঞ্জ',
  Sitakunda: 'সীতাকুণ্ড',
  Patiya: 'পটিয়া',
  Hathazari: 'হাটহাজারী',
  Rupganj: 'রূপগঞ্জ',
  Sonargaon: 'সোনারগাঁও',
  Araihazar: 'আড়াইহাজার',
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

export const COPY = {
  bn: {
    brand: 'চৌহদ্দি',
    tagline: 'যাচাইকৃত জমি, বাংলাদেশ',
    nav: {
      listings: 'লিস্টিং',
      details: 'জমির বিবরণ',
      seller: 'জমি বিক্রি করুন',
      admin: 'অ্যাডমিন',
    },
    header: {
      signIn: 'সাইন ইন',
      signOut: 'সাইন আউট',
      postListing: 'বিজ্ঞাপন দিন',
      navAria: 'প্রধান মেনু',
      switchLangAria: 'ভাষা পরিবর্তন করুন',
    },
    footer: {
      copyright: '© ২০২৬ চৌহদ্দি (Couhoddi)। ক্রেতা ও বিক্রেতার মধ্যে কাগজপত্রসহ যোগাযোগের প্ল্যাটফর্ম।',
      disclaimerLabel: 'দায়বদ্ধতা:',
      disclaimer:
        'প্রতিটি নথি প্রকাশের আগে অভ্যন্তরীণ কর্তৃপক্ষ প্রাথমিক যাচাই করে। চূড়ান্ত বৈধতা উকিল/সরকারি অফিসে নিশ্চিত করুন।',
    },
    auth: {
      titleMethod: 'চৌহদ্দিতে সাইন ইন করুন',
      titlePhone: 'মোবাইল নম্বর যাচাই করুন',
      titleOtp: 'ভেরিফিকেশন কোড লিখুন',
      descMethod:
        'লিস্টিং দেখতে, ফিল্টার করতে এবং জমির কাগজপত্র ডাউনলোড করতে গুগল অ্যাকাউন্ট দিয়ে সাইন ইন করুন।',
      descPhone: 'আপনার মোবাইল নম্বরে ৬ সংখ্যার একটি ওটিপি (OTP) পাঠানো হবে।',
      descOtpPrefix: 'কোড পাঠানো হয়েছে',
      continueGoogle: 'গুগল দিয়ে চালিয়ে যান',
      or: 'অথবা',
      verifyPhone: 'মোবাইল নম্বর দিয়ে যাচাই (OTP)',
      phoneLabel: 'বাংলাদেশি মোবাইল নম্বর',
      phonePlaceholder: '1712 345678',
      sendOtp: 'ওটিপি পাঠান',
      otherOptions: 'অন্য মাধ্যমে সাইন ইন করুন',
      otpLabel: '৬ সংখ্যার কোড',
      changeNumber: 'নম্বর বদলান',
      otpHintPrefix: 'আপনার মোবাইলে আসা ৬ সংখ্যার SMS কোডটি লিখুন',
      verifySignIn: 'যাচাই ও সাইন ইন',
      resendIn: (s: number) => `${toBanglaDigits(s)} সেকেন্ড পর আবার পাঠান`,
      resendOtp: 'আবার ওটিপি পাঠান',
      back: 'পিছনে',
      prototypeNote: 'Firebase Google Authentication দ্বারা সুরক্ষিত',
      errInvalidPhone: 'সঠিক বাংলাদেশি মোবাইল নম্বর লিখুন (যেমন 1712345678)।',
      errInvalidOtp: '৬ সংখ্যার ভেরিফিকেশন কোডটি লিখুন।',
      errGoogleFail: 'গুগল দিয়ে সাইন ইন করা যায়নি। Firebase Console-এ Google Sign-in চালু আছে কিনা দেখুন।',
      errSendOtpFail: 'ওটিপি পাঠানো যায়নি। Firebase Console-এ Phone Auth ও ডোমেইন যাচাই করুন।',
      errVerifyFail: 'ভেরিফিকেশন কোডটি সঠিক নয় বা মেয়াদ শেষ হয়ে গেছে।',
      mockGoogleName: 'রহিম উদ্দিন',
      mockGoogleInitials: 'র',
      mockPhoneInitials: 'ফো',
      reasonUnlockDocs: 'মালিকের ফোন নম্বর এবং খতিয়ান, দাগ ও দলিল ডাউনলোড করতে প্রথমে সাইন ইন করুন।',
      reasonPayUnlock: 'পেমেন্ট করে এই জমির অফিসিয়াল কাগজপত্র ডাউনলোড করতে সাইন ইন করুন।',
      reasonViewListing: 'জমির বিস্তারিত তথ্য, ছবির গ্যালারি ও লোকেশন দেখতে সাইন ইন করুন।',
      reasonFilterListings: 'জেলা, উপজেলা, মূল্য ও পরিমাণ অনুযায়ী ফিল্টার করতে সাইন ইন করুন।',
      reasonPostListing: 'নতুন জমির লিস্টিং জমা দিতে প্রথমে সাইন ইন করুন।',
      adminOnlyTitle: 'শুধুমাত্র অ্যাডমিনের জন্য',
      adminOnlyDesc: 'এই পেজে প্রবেশের অনুমতি আপনার অ্যাকাউন্টে নেই।',
      signInToSellTitle: 'জমি লিস্টিং করতে সাইন ইন করুন',
      signInToSellDesc: 'নতুন জমির তথ্য ও নথি জমা দিতে প্রথমে আপনার গুগল অ্যাকাউন্ট দিয়ে সাইন ইন করুন।',
      backToListings: 'লিস্টিংয়ে ফিরে যান',
      checkingAccess: 'অ্যাক্সেস যাচাই হচ্ছে…',
    },
    notFound: {
      code: '৪০৪',
      title: 'পেজটি পাওয়া যায়নি',
      desc: 'আপনি যে লিংকটি খুঁজছেন সেটি পাওয়া যায়নি, সরিয়ে নেওয়া হয়েছে, অথবা লিস্টিংটি এখনো অনুমোদিত হয়নি।',
      homeBtn: 'হোমপেজে ফিরে যান',
    },
    listings: {
      eyebrow: 'খতিয়ান ও দাগ নথি প্রাথমিক যাচাইয়ের পর প্রতিটি লিস্টিং প্রকাশিত হয়',
      headingStart: 'মৌজা থেকে দলিল —',
      headingHighlight: 'নিশ্চিন্তে',
      headingEnd: 'খুঁজে নিন আপনার পছন্দের জমি।',
      heading: 'মৌজা থেকে দলিল — নিশ্চিন্তে খুঁজে নিন আপনার পছন্দের জমি।',
      subheading:
        'জেলা, উপজেলা ও মৌজা অনুযায়ী যাচাইকৃত জমি খুঁজুন। সরাসরি যোগাযোগের আগেই প্রয়োজনীয় কাগজপত্র দেখে নিন।',
      resultsHeading: 'সর্বশেষ লিস্টিং',
      resultsPrefix: 'সর্বশেষ',
      resultsHighlight: 'লিস্টিং',
      resultsCount: (n: number) => `${toBanglaDigits(n)} টি জমি পাওয়া গেছে`,
      viewGrid: 'গ্রিড',
      viewList: 'লিস্ট',
      sortLabel: 'সাজান',
      sortNewest: 'নতুন প্রথম',
      sortPriceAsc: 'দাম: কম → বেশি',
      sortPriceDesc: 'দাম: বেশি → কম',
      sortSizeDesc: 'পরিমাণ: বড় → ছোট',
      emptyTitle: 'এই ফিল্টারে কোনো জমি পাওয়া যায়নি।',
      clearFilters: 'ফিল্টার মুছুন',
      loading: 'লিস্টিং লোড হচ্ছে…',
      loadError: 'লিস্টিং লোড করা যায়নি। ইন্টারনেট সংযোগ ও Firebase কনফিগারেশন দেখে নিন।',
      retry: 'আবার চেষ্টা করুন',
      emptyAllTitle: 'এখনো কোনো অনুমোদিত লিস্টিং নেই।',
      emptyAllDesc: 'প্রথম জমি যোগ করতে "জমি বিক্রি করুন" থেকে লিস্টিং জমা দিন — অ্যাডমিন অনুমোদনের পর এখানে দেখা যাবে।',
      postFirst: 'জমি যোগ করুন',
    },
    howItWorks: {
      eyebrow: 'সহজ ৩টি ধাপে',
      title: 'কীভাবে কাজ করে চৌহদ্দি',
      steps: [
        {
          title: 'জমি খুঁজুন ও বাছাই করুন',
          desc: 'বিভাগ, জেলা, উপজেলা ও মৌজা অনুযায়ী যাচাইকৃত জমির ছবি ও প্রাথমিক তথ্য দেখুন।',
        },
        {
          title: 'কাগজপত্র আনলক করুন',
          desc: '৳ ৩০০ (বেসিক) বা ৳ ৫০০ (পূর্ণাঙ্গ) পেমেন্ট করে খতিয়ান, দাগ, দলিল ও ওয়ারিশান পিডিএফ ডাউনলোড করুন।',
        },
        {
          title: 'সরাসরি মালিকের সাথে যোগাযোগ',
          desc: 'মালিকের ফোন নম্বর পেয়ে কাগজপত্র যাচাই ও পরবর্তী আলোচনার জন্য সরাসরি কথা বলুন।',
        },
      ],
    },
    filters: {
      searchLabel: 'কিওয়ার্ড অনুসন্ধান',
      searchAria: 'মৌজা, উপজেলা, জেলা বা কিওয়ার্ড দিয়ে খুঁজুন',
      searchPlaceholder: 'জমির নাম, মৌজা বা কিওয়ার্ড লিখুন...',
      searchBtn: 'খুঁজুন',
      division: 'বিভাগ',
      allDivisions: 'সকল বিভাগ',
      district: 'জেলা',
      allDistricts: 'সকল জেলা',
      selectDivisionFirst: 'আগে বিভাগ বেছে নিন',
      upazila: 'উপজেলা',
      allUpazilas: 'সকল উপজেলা',
      selectDistrictFirst: 'আগে জেলা বেছে নিন',
      mouza: 'মৌজা',
      allMouzas: 'সকল মৌজা',
      selectUpazilaFirst: 'আগে উপজেলা বেছে নিন',
      noMouza: 'কোনো মৌজা নেই',
      price: 'মূল্য সীমা (টাকা)',
      anyPrice: 'যেকোনো মূল্য',
      size: 'জমির পরিমাণ',
      anySize: 'যেকোনো পরিমাণ',
    },
    card: {
      verified: 'যাচাইকৃত',
      locationSr: 'অবস্থান',
      sizeSr: 'জমির পরিমাণ',
      mouzaLabel: 'মৌজা',
      viewDetails: 'বিস্তারিত দেখুন',
    },
    gallery: {
      aria: 'জমির ছবি',
      prev: 'আগের ছবি',
      next: 'পরের ছবি',
      photoOf: (i: number, total: number) => `ছবি ${toBanglaDigits(i)} / ${toBanglaDigits(total)}`,
      showPhoto: (i: number) => `ছবি ${toBanglaDigits(i)} দেখুন`,
    },
    details: {
      back: 'লিস্টিং-এ ফিরে যান',
      notFound: 'লিস্টিংটি পাওয়া যায়নি বা এখনো অনুমোদিত হয়নি।',
      descriptionHeading: 'জমির বিবরণ',
      verifiedBadge: 'যাচাইকৃত লিস্টিং',
      pendingBadge: 'যাচাই প্রক্রিয়াধীন',
      mouzaLabel: 'মৌজা',
      factsHeading: 'মূল তথ্য',
      price: 'মূল্য',
      landSize: 'জমির পরিমাণ',
      decimalSub: (n: number) => `${toBanglaDigits(n)} শতাংশ`,
      owner: 'মালিকের নাম',
      ownerSub: 'খতিয়ান অনুযায়ী',
      possession: 'কার দখলে আছে',
      possessionSub: 'দখল হস্তান্তরের অবস্থা',
      landType: 'জমির ধরন',
      landTypeSub: 'নথিভুক্ত শ্রেণি',
      mouza: 'মৌজা',
      mapHeading: 'অবস্থান ও গুগল ম্যাপ',
      mapLabel: (mouza: string) => `গুগল ম্যাপ · মৌজা ${mouza}`,
      mapPlaceholder: 'ম্যাপ এম্বেড প্রয়োজনীয় (ঐচ্ছিক)',
      mapApproxNote: 'পিনটি আনুমানিক অবস্থান দেখাচ্ছে',
      openInMaps: 'Google Maps-এ খুলুন',
      askingPrice: 'চাহিদাকৃত মূল্য',
      dagNo: 'দাগ নং',
      khatianNo: 'খতিয়ান নং',
      unlockBtn: 'কাগজপত্র আনলক করুন',
      quickContact: {
        title: 'দ্রুত যোগাযোগ',
        hotlineLabel: 'সেলার হটলাইন',
        replyLabel: 'রিপ্লাই টাইম',
        replyValue: 'সাধারণত ২ ঘণ্টার মধ্যে',
        verifyLabel: 'ভেরিফিকেশন',
        verifyValue: 'প্রাথমিক নথি যাচাইকৃত',
      },
      oneTime: 'এককালীন',
      planSubtitle: 'খতিয়ান, দাগ, দলিল আনলক করতে প্ল্যান বেছে নিন',
      securePaymentNote: 'নিরাপদ পেমেন্ট · একবার পেমেন্টে এই সেশনে আনলক',
      basicFeatures: ['মালিকের ফোন নম্বর', 'খতিয়ান ও দাগের স্ক্যান', 'ম্যাপ লিংক'],
      fullFeatures: [
        'ফোন নম্বর, খতিয়ান, দাগ',
        'নিবন্ধিত দলিল (PDF)',
        'ওয়ারিশান সনদ',
        'কোর্টের আদেশ (যদি থাকে)',
      ],
    },
    locked: {
      heading: 'মালিকের নম্বর ও অফিসিয়াল নথিপত্র',
      locked: 'লক করা আছে',
      unlockedBadge: 'আনলকড (ডেমো)',
      unlockedBasicBadge: 'বেসিক আনলকড (৳ ৩০০)',
      unlockedFullBadge: 'পূর্ণাঙ্গ আনলকড (৳ ৫০০)',
      simulatedBanner: (amount: number) =>
        `পেমেন্ট সিমুলেট করা হয়েছে (৳ ${toBanglaDigits(amount)})। নির্বাচিত নথি ও মালিকের নম্বর এই সেশনের জন্য আনলক হয়েছে।`,
      selectPlanLabel: 'ডকুমেন্ট আনলক প্যাকেজ নির্বাচন করুন',
      plans: {
        basic: {
          title: 'বেসিক নথি প্যাক',
          priceLabel: '৳ ৩০০',
          badge: 'প্রাথমিক যাচাই',
          desc: 'মালিকের ফোন নম্বর, খতিয়ান ও দাগ / প্লট ম্যাপ',
          cta: '৩০০ টাকা পেমেন্ট করে আনলক করুন',
        },
        full: {
          title: 'পূর্ণাঙ্গ নথি প্যাক',
          priceLabel: '৳ ৫০০',
          badge: 'সবচেয়ে জনপ্রিয়',
          desc: 'ফোন নম্বর, খতিয়ান, দাগ, নিবন্ধিত দলিল ও ওয়ারিশান / কোর্টের আদেশ',
          cta: '৫০০ টাকা পেমেন্ট করে সব নথি আনলক করুন',
        },
      },
      upgradeBanner: 'নিবন্ধিত দলিল ও ওয়ারিশান সনদ দেখতে বাকি ২০০ টাকা দিয়ে পূর্ণাঙ্গ প্যাকে আপগ্রেড করুন।',
      upgradeBtn: '৳ ২০০ দিয়ে আপগ্রেড করুন',
      lockedDocTag: 'পূর্ণাঙ্গ প্যাকে (৳ ৫০০)',
      docs: [
        'খতিয়ান (রেকর্ড অব রাইটস)',
        'দাগ / প্লট ম্যাপ',
        'নিবন্ধিত দলিল',
        'ওয়ারিশান সনদ / কোর্টের আদেশ',
      ],
      pdfMeta: (dag: string) => `${dag} · পিডিএফ · ২.৪ মেগাবাইট`,
      downloadPdf: 'পিডিএফ',
      overlayTitle: 'মালিকের ফোন নম্বর ও অফিসিয়াল পিডিএফ নথি (খতিয়ান, দাগ, দলিল) আনলক করুন',
      payBtn: 'পেমেন্ট করে আনলক ও ডাউনলোড করুন',
      trustSignedIn: 'বিকাশ, নগদ ও কার্ড · একবার পেমেন্ট',
      trustSignedOut: 'সাইন ইন প্রয়োজন · বিকাশ, নগদ ও কার্ড',
      unlockedBanner: (amount: number) =>
        `পেমেন্ট সম্পন্ন (৳ ${toBanglaDigits(amount)})। নথি ও মালিকের নম্বর আনলক হয়েছে।`,
      linksExpiryNote: 'নিরাপত্তার স্বার্থে ডাউনলোড লিংক ১০ মিনিটের জন্য বৈধ',
      reloadLinks: 'নতুন লিংক নিন',
      openPdf: 'খুলুন',
      loadPaymentsError: 'পেমেন্ট তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।',
      paymentsLoading: 'পেমেন্ট তথ্য লোড হচ্ছে…',
      unlockError: 'নথি আনলক করা যায়নি। আবার চেষ্টা করুন।',
      phoneUnavailable: 'নম্বর দেওয়া হয়নি',
      docsPreparing: 'নিরাপদ ডাউনলোড লিংক তৈরি হচ্ছে…',
      payment: {
        title: 'পেমেন্ট সম্পন্ন করুন',
        subtitle:
          'প্ল্যান ও পেমেন্ট মাধ্যম বেছে নিন। পেমেন্ট সম্পন্ন হলেই নথি ও মালিকের নম্বর সাথে সাথে আনলক হবে।',
        listingLabel: 'লিস্টিং',
        planLabel: 'প্ল্যান',
        amountLabel: 'পরিমাণ',
        methodLabel: 'পেমেন্ট মাধ্যম',
        bkash: 'বিকাশ',
        nagad: 'নগদ',
        sandboxBadge: 'স্যান্ডবক্স (টেস্ট)',
        sandboxNote:
          'এটি স্যান্ডবক্স/টেস্ট পেমেন্ট — কোনো আসল টাকা কাটবে না। নিচের বাটনে চাপলে একটি টেস্ট পেমেন্ট রেকর্ড তৈরি হবে এবং নথি সাথে সাথে আনলক হবে।',
        sandboxPayBtn: 'স্যান্ডবক্স পেমেন্ট নিশ্চিত করুন',
        manualNote: 'উপরের নম্বরে সেন্ড মানি করে TrxID নিচে লিখুন।',
        manualNumberLabel: 'সেন্ড মানি নম্বর',
        manualNumberMissing:
          'সার্ভারে মার্চেন্ট নম্বর কনফিগার করা নেই (NEXT_PUBLIC_PAYMENT_BKASH_NUMBER / _NAGAD_NUMBER)।',
        txIdLabel: 'ট্রানজেকশন আইডি (TrxID)',
        txIdPlaceholder: 'যেমন: 9F7A2C1B8D',
        submitBtn: 'পেমেন্ট জমা দিন',
        submitting: 'জমা হচ্ছে…',
        successTitle: 'পেমেন্ট সম্পন্ন হয়েছে',
        successDesc:
          'নথি ও মালিকের নম্বর আনলক হয়েছে। এই জানালা বন্ধ করলে নথিগুলো দেখতে ও ডাউনলোড করতে পাবেন।',
        successTx: (txId: string) => `TrxID: ${txId}`,
        closeBtn: 'বন্ধ করুন',
        upgradePlanLabel: 'পূর্ণাঙ্গ প্যাকে আপগ্রেড',
        errMethod: 'পেমেন্ট মাধ্যম বেছে নিন।',
        errTxShort: 'কমপক্ষে ৬ অক্ষরের সঠিক TrxID লিখুন।',
        errAuth: 'সেশন মেয়াদোত্তীর্ণ — আবার সাইন ইন করুন।',
        errInvalid: 'তথ্য সঠিক নয়। আবার চেষ্টা করুন।',
        errNotAvailable: 'এই লিস্টিংটি এখন পেমেন্টের জন্য উপলব্ধ নয়।',
        errDuplicateTx: 'এই TrxID আগেই ব্যবহার করা হয়েছে।',
        errAlreadyUnlocked: 'এই লিস্টিংয়ের নথি আগেই আনলক করা আছে।',
        errGeneric: 'পেমেন্ট জমা দেওয়া যায়নি। আবার চেষ্টা করুন।',
      },
    },
    seller: {
      pageTitle: 'আপনার জমি লিস্টিং করুন',
      headingStart: 'আপনার জমি',
      headingHighlight: 'লিস্টিং করুন',
      pageDesc:
        'অ্যাডমিন প্রতিটি কাগজপত্র প্রাথমিক যাচাই-বাছাই করে অনুমোদন দেওয়ার পরই আপনার জমি ওয়েবসাইটে প্রকাশিত হবে।',
      stepOf: (step: number) => `ধাপ ${toBanglaDigits(step)} / ৪`,
      stepLabels: ['পরিচয়', 'অবস্থান', 'ছবি', 'নথি'],
      prevBtn: 'পূর্ববর্তী ধাপ',
      nextBtn: 'পরবর্তী ধাপ',
      ownerHint: 'খতিয়ানে যে নাম আছে হুবহু সেটি দিন',
      step1Title: 'প্রাথমিক তথ্য ও পরিচয়',
      step1Desc: 'খতিয়ান ও এনআইডি (NID) অনুযায়ী মালিকের সঠিক তথ্য দিন।',
      ownerLabel: 'মালিকের নাম',
      ownerPlaceholder: 'যেমন: মো. রফিকুল ইসলাম',
      nidLabel: 'মালিকের এনআইডি (NID) নম্বর',
      nidPlaceholder: '১০ বা ১৭ সংখ্যার এনআইডি নম্বর',
      phoneLabel: 'মালিকের মোবাইল নম্বর',
      phoneHint: 'ফোন OTP যাচাই আপাতত বন্ধ আছে — এখন ডামি বা যেকোনো মোবাইল নম্বর ব্যবহার করতে পারেন।',
      phoneHintSent: 'OTP যাচাই শীঘ্রই চালু হবে।',
      verifyOtpBtn: 'OTP শীঘ্রই আসছে',
      resendOtpBtn: 'আবার পাঠান',
      priceLabel: 'চাহিদাকৃত মূল্য (টাকা)',
      sizeLabel: 'জমির পরিমাণ',
      unitShatak: 'শতাংশ',
      unitAcre: 'একর',
      possessionLabel: 'কার দখলে আছে',
      titleLabel: 'বিজ্ঞাপনের শিরোনাম (ঐচ্ছিক)',
      titlePlaceholder: 'যেমন: ঢাকা–আরিচা মহাসড়ক সংলগ্ন আবাসিক প্লট',
      descriptionLabel: 'জমির বিবরণ (ঐচ্ছিক)',
      descriptionPlaceholder: 'জমির বৈশিষ্ট্য, রাস্তা, সীমানা ইত্যাদি সংক্ষেপে লিখুন',
      step2Title: 'জমির অবস্থান',
      step2Desc: 'জেলা, উপজেলা ও মৌজাসহ সঠিক ঠিকানা দিন। গুগল ম্যাপ লোকেশন ঐচ্ছিক।',
      districtLabel: 'জেলা',
      districtPlaceholder: 'জেলা নির্বাচন করুন',
      upazilaLabel: 'উপজেলা',
      upazilaPlaceholder: 'উপজেলা নির্বাচন করুন',
      upazilaSelectFirst: 'আগে জেলা বেছে নিন',
      mouzaLabel: 'মৌজা',
      mouzaPlaceholder: 'যেমন: আশুলিয়া',
      dagLabel: 'দাগ নম্বর',
      dagPlaceholder: 'যেমন: RS 1123',
      khatianLabel: 'খতিয়ান নম্বর',
      khatianPlaceholder: 'যেমন: CS 448',
      mapLabel: 'গুগল ম্যাপ লিংক (ঐচ্ছিক)',
      mapHint: 'গুগল ম্যাপে জমির স্থানে পিন বসিয়ে শেয়ার লিংক পেস্ট করুন।',
      step3Title: 'জমির ছবি আপলোড',
      step3Desc: 'জমির পরিষ্কার ছবি আপলোড করুন (রাস্তা, সীমানা, আশপাশের পরিবেশসহ)। ক্রেতা প্রথমে এগুলো দেখবেন।',
      step4Title: 'নথিপত্র আপলোড (পিডিএফ)',
      step4Desc:
        'ক্রেতা পেমেন্ট করে এই নথিগুলো ডাউনলোড করবেন। শুধুমাত্র বিক্রয় বা খারিজের জন্য প্রকাশযোগ্য পাবলিক কাগজপত্র আপলোড করুন।',
      saveDraft: 'খসড়া সংরক্ষণ',
      submitBtn: 'অ্যাডমিন অনুমোদনের জন্য জমা দিন',
      submittedTitle: 'অ্যাডমিন অনুমোদনের জন্য জমা দেওয়া হয়েছে',
      submittedDesc:
        'আমাদের টিম আপনার খতিয়ান, দাগ ও দলিল প্রাথমিক যাচাই করবে। অনুমোদন হলে আপনার জমি ওয়েবসাইটে শো করবে এবং এসএমএসে জানানো হবে।',
      addAnother: 'আরেকটি জমি যোগ করুন',
      submitting: 'ছবি আপলোড ও জমা হচ্ছে…',
      submitError: 'লিস্টিং জমা দেওয়া যায়নি। ইন্টারনেট ও Cloudinary সেটআপ দেখে আবার চেষ্টা করুন।',
      submitPermissionError:
        'লিস্টিং জমা দেওয়া যায়নি — ডাটাবেসের অনুমতি নেই। নিরাপত্তা নিয়ম (Firestore rules) আপডেট করা হয়নি; অ্যাডমিনের সাথে যোগাযোগ করুন।',
      requiredFields: 'অনুগ্রহ করে সব প্রয়োজনীয় ঘর সঠিকভাবে পূরণ করুন।',
      photosRequired: 'কমপক্ষে একটি জমির ছবি আপলোড করুন।',
      docsRequired: 'কমপক্ষে একটি নথি (পিডিএফ) আপলোড করুন।',
    },
    upload: {
      dropTitle: 'ফাইল এখানে ড্র্যাগ ও ড্রপ করুন',
      dropHint: 'খতিয়ান, দাগ, দলিল, ওয়ারিশান সনদ বা কোর্টের আদেশ আপলোড করুন (শুধু পিডিএফ, সর্বোচ্চ ২৫ MB)',
      legalNote: 'আইনের বাইরে বা গোপনীয় কোনো সরকারি নথি আপলোড করবেন না।',
      browse: 'ফাইল নির্বাচন করুন',
      ariaInput: 'পিডিএফ নথি আপলোড করুন',
      skippedErr: (n: number) =>
        `${toBanglaDigits(n)} টি ফাইল বাদ দেওয়া হয়েছে — শুধু পিডিএফ ও সর্বোচ্চ ২৫ MB অনুমোদিত।`,
      listAria: 'আপলোডকৃত নথিসমূহ',
      selected: 'নির্বাচিত',
      removeAria: (name: string) => `${name} মুছে ফেলুন`,
    },
    photoUpload: {
      dropTitle: 'জমির ছবি এখানে ড্র্যাগ ও ড্রপ করুন',
      dropHint: 'JPG, PNG বা WebP (সর্বোচ্চ ১০টি ছবি, প্রতিটি সর্বোচ্চ ৫ MB)',
      browse: 'ছবি নির্বাচন করুন',
      ariaInput: 'জমির ছবি আপলোড করুন',
      skippedErr: (n: number) =>
        `${toBanglaDigits(n)} টি ছবি বাদ দেওয়া হয়েছে — শুধু JPG/PNG/WebP, সর্বোচ্চ ৫ MB এবং মোট ১০টি ছবি অনুমোদিত।`,
      coverBadge: 'প্রধান ছবি',
      countLabel: (count: number) => `${toBanglaDigits(count)} / ১০ টি ছবি নির্বাচিত`,
      removeAria: (name: string) => `${name} সরিয়ে ফেলুন`,
      listAria: 'নির্বাচিত জমির ছবি',
    },
    admin: {
      title: 'অ্যাডমিন ড্যাশবোর্ড',
      titlePrefix: 'অ্যাডমিন',
      titleHighlight: 'ড্যাশবোর্ড',
      desc: 'প্রতিটি লিস্টিং যাচাই করে অনুমোদন দিন — নথি দেখুন, যাচাই করুন, তারপর লাইভ করুন।',
      reportBtn: 'রিপোর্ট',
      newListingBtn: 'নতুন লিস্টিং',
      exportBtn: 'এক্সপোর্ট',
      refreshBtn: 'রিফ্রেশ',
      queueTitle: 'লিস্টিং রিভিউ কিউ',
      lastUpdated: (time: string) => `শেষ আপডেট: ${time}`,
      statTotal: 'মোট লিস্টিং',
      statPending: 'অনুমোদনের অপেক্ষায়',
      statApproved: 'অনুমোদিত',
      statRejected: 'প্রত্যাখ্যাত',
      searchPlaceholder: 'লিস্টিং আইডি, মালিকের নাম বা লোকেশন দিয়ে খুঁজুন...',
      filterAllDistricts: 'সকল জেলা',
      filterAll: 'সকল',
      summaryAria: 'অবস্থার সারসংক্ষেপ',
      colId: 'লিস্টিং আইডি',
      colOwner: 'মালিক',
      colLocation: 'অবস্থান',
      colSubmitted: 'জমা দেওয়ার তারিখ',
      colDocs: 'নথি',
      colStatus: 'স্ট্যাটাস',
      colActions: 'অ্যাকশন',
      filesChip: (n: number) => `${toBanglaDigits(n)} ফাইল`,
      viewDocsAria: (id: string) => `${id} এর নথি দেখুন`,
      approve: 'অনুমোদন',
      reject: 'প্রত্যাখ্যান',
      loading: 'তালিকা লোড হচ্ছে…',
      loadError: 'লিস্টিং লোড করা যায়নি। অ্যাডমিন অনুমতি ও ইন্টারনেট সংযোগ দেখুন।',
      retry: 'আবার চেষ্টা করুন',
      empty: 'এখনো কোনো লিস্টিং জমা পড়েনি।',
      emptyFiltered: 'এই ফিল্টারে কোনো লিস্টিং পাওয়া যায়নি।',
      actionError: 'অবস্থা পরিবর্তন করা যায়নি। আবার চেষ্টা করুন।',
      statusPending: 'অপেক্ষমাণ',
      statusApproved: 'অনুমোদিত',
      statusRejected: 'প্রত্যাখ্যাত',
      docsCount: (n: number) => `${toBanglaDigits(n)} টি`,
      phoneLabel: 'ফোন',
      mouzaLabel: 'মৌজা',
      noDocs: 'কোনো নথি সংযুক্ত করা হয়নি।',
      tabListings: 'লিস্টিং',
      tabPayments: 'পেমেন্ট',
      paymentsTitle: 'পেমেন্ট রেকর্ড',
      paymentsDesc:
        'গ্রাহকদের পেমেন্টের বিবরণ। কোনো অনুমোদনের প্রয়োজন নেই — পেমেন্ট সম্পন্ন হলেই নথি আনলক হয়।',
      paymentsLoading: 'পেমেন্ট তালিকা লোড হচ্ছে…',
      paymentsLoadError: 'পেমেন্ট লোড করা যায়নি। অ্যাডমিন অনুমতি ও ইন্টারনেট সংযোগ দেখুন।',
      paymentsEmpty: 'এখনো কোনো পেমেন্ট জমা পড়েনি।',
      paymentsEmptyFiltered: 'এই ফিল্টারে কোনো পেমেন্ট পাওয়া যায়নি।',
      paymentsSearch: 'বায়ার, লিস্টিং আইডি বা TrxID দিয়ে খুঁজুন...',
      colBuyer: 'বায়ার',
      colListing: 'লিস্টিং',
      colAmount: 'পরিমাণ',
      colMethod: 'মাধ্যম',
      colTrx: 'TrxID',
      colDate: 'তারিখ',
      payStatusPending: 'অপেক্ষমাণ',
      payStatusVerified: 'সম্পন্ন',
      payStatusRejected: 'বাতিল',
      sandboxBadge: 'স্যান্ডবক্স',
      manualBadge: 'ম্যানুয়াল',
      buyerFallback: 'বায়ার',
      review: {
        title: 'লিস্টিং ও নথি যাচাই',
        subtitle: 'অনুমোদনের আগে মালিকের তথ্য, ছবি ও সংযুক্ত পিডিএফ নথি ভালোভাবে দেখে নিন।',
        detailsHeading: 'জমি ও মালিকের তথ্য',
        photosHeading: 'জমির ছবি',
        docsHeading: 'সংযুক্ত নথিসমূহ (PDF)',
        docsLoading: 'নিরাপদ লিংক তৈরি হচ্ছে…',
        docsErrorPrefix: 'সুরক্ষিত লিংক তৈরি করা যায়নি:',
        docsFallbackHint: 'সার্ভারে FIREBASE_ADMIN_* ও Cloudinary কী কনফিগার করা থাকলে এখান থেকেই সরাসরি PDF খোলা যাবে।',
        docsExpiryNote: 'নিরাপত্তার স্বার্থে প্রতিটি লিংক ১০ মিনিটের জন্য কার্যকর থাকবে।',
        openDoc: 'খুলুন',
        downloadDoc: 'ডাউনলোড',
        nidLabel: 'এনআইডি নং',
        priceLabel: 'চাহিদাকৃত মূল্য',
        sizeLabel: 'জমির পরিমাণ',
        possessionLabel: 'দখল অবস্থা',
        dagLabel: 'দাগ নং',
        khatianLabel: 'খতিয়ান নং',
        mapsLabel: 'গুগল ম্যাপ',
        openMap: 'ম্যাপে দেখুন',
        descriptionLabel: 'বিবরণ',
        approveBtn: 'যাচাই সম্পন্ন — অনুমোদন করুন',
        rejectBtn: 'প্রত্যাখ্যান করুন',
        closeBtn: 'বন্ধ করুন',
      },
    },
  },
  en: {
    brand: 'Couhoddi',
    tagline: 'Verified land, Bangladesh',
    nav: {
      listings: 'Listings',
      details: 'Property Details',
      seller: 'Sell Land',
      admin: 'Admin',
    },
    header: {
      signIn: 'Sign in',
      signOut: 'Sign out',
      postListing: 'Post a listing',
      navAria: 'Primary navigation',
      switchLangAria: 'Switch language',
    },
    footer: {
      copyright: '© 2026 Couhoddi. Connecting buyers and sellers with verified land documents.',
      disclaimerLabel: 'Disclaimer:',
      disclaimer:
        'All documents are preliminarily reviewed before listing. Please confirm final legal validity with a lawyer or government land office.',
    },
    auth: {
      titleMethod: 'Sign in to Couhoddi',
      titlePhone: 'Verify your phone',
      titleOtp: 'Enter verification code',
      descMethod:
        'Sign in with Google to view details, filter listings, and download land documents.',
      descPhone: 'We will send a 6-digit one-time password (OTP) to your mobile number.',
      descOtpPrefix: 'Code sent to',
      continueGoogle: 'Continue with Google',
      or: 'OR',
      verifyPhone: 'Verify by Phone (OTP)',
      phoneLabel: 'Bangladesh mobile number',
      phonePlaceholder: '1712 345678',
      sendOtp: 'Send OTP',
      otherOptions: 'Other sign-in options',
      otpLabel: '6-digit code',
      changeNumber: 'Change number',
      otpHintPrefix: 'Enter the 6-digit SMS code sent to your mobile',
      verifySignIn: 'Verify & Sign in',
      resendIn: (s: number) => `Resend OTP in ${s}s`,
      resendOtp: 'Resend OTP',
      back: 'Back',
      prototypeNote: 'Secured by Firebase Google Authentication',
      errInvalidPhone: 'Enter a valid Bangladesh mobile number (e.g. 1712345678).',
      errInvalidOtp: 'Enter the 6-digit verification code.',
      errGoogleFail: 'Unable to sign in with Google. Ensure Google provider is enabled in Firebase Console.',
      errSendOtpFail: 'Could not send OTP. Verify Phone Auth and authorized domain in Firebase Console.',
      errVerifyFail: 'Invalid or expired verification code.',
      mockGoogleName: 'Rahim Uddin',
      mockGoogleInitials: 'RU',
      mockPhoneInitials: 'BD',
      reasonUnlockDocs: 'Sign in to unlock owner contact and official Khatian, Dag & Deed documents.',
      reasonPayUnlock: 'Sign in to pay and unlock official documents for this property.',
      reasonViewListing: 'Sign in to view full property details, photos, and map location.',
      reasonFilterListings: 'Sign in to search and filter listings by District, Upazila, price, or size.',
      reasonPostListing: 'Sign in to submit a new land listing.',
      adminOnlyTitle: 'Admins only',
      adminOnlyDesc: 'Your account does not have permission to view this page.',
      signInToSellTitle: 'Sign in to list your land',
      signInToSellDesc: 'Please sign in with your Google account before submitting land details and documents.',
      backToListings: 'Back to listings',
      checkingAccess: 'Checking access…',
    },
    notFound: {
      code: '404',
      title: 'Page not found',
      desc: 'The link you opened does not exist, was moved, or refers to a listing that has not been approved yet.',
      homeBtn: 'Back to home',
    },
    listings: {
      eyebrow: 'Every listing checked against Khatian & Dag records',
      headingStart: 'From Mouza to Deed — find land',
      headingHighlight: 'with confidence.',
      headingEnd: '',
      heading: 'Find land you can trust, from Mouza to Deed.',
      subheading:
        'Search verified plots across Bangladesh by District, Upazila and Mouza. See the records before you visit.',
      resultsHeading: 'Latest listings',
      resultsPrefix: 'Latest',
      resultsHighlight: 'listings',
      resultsCount: (n: number) => `${n} ${n === 1 ? 'property' : 'properties'} found`,
      viewGrid: 'Grid',
      viewList: 'List',
      sortLabel: 'Sort',
      sortNewest: 'Newest first',
      sortPriceAsc: 'Price: Low → High',
      sortPriceDesc: 'Price: High → Low',
      sortSizeDesc: 'Size: Largest first',
      emptyTitle: 'No properties match these filters.',
      clearFilters: 'Clear filters',
      loading: 'Loading listings…',
      loadError: 'Could not load listings. Check your internet connection and Firebase setup.',
      retry: 'Try again',
      emptyAllTitle: 'No approved listings yet.',
      emptyAllDesc: 'Submit the first one from "Sell Land" — it will appear here once an admin approves it.',
      postFirst: 'Post a listing',
    },
    howItWorks: {
      eyebrow: 'In 3 simple steps',
      title: 'How Couhoddi works',
      steps: [
        {
          title: 'Search & shortlist plots',
          desc: 'Browse verified listings by Division, District, Upazila and Mouza with clear photos and key details.',
        },
        {
          title: 'Unlock official PDFs',
          desc: 'Pay BDT 300 (Basic) or BDT 500 (Complete) to access time-limited Khatian, Dag, Deed & Warishan PDFs.',
        },
        {
          title: 'Contact the owner directly',
          desc: 'Get the owner’s phone number to verify records and continue discussions directly.',
        },
      ],
    },
    filters: {
      searchLabel: 'Keyword search',
      searchAria: 'Search by Mouza, Upazila, District or keyword',
      searchPlaceholder: 'Search by title, Mouza or keyword...',
      searchBtn: 'Search',
      division: 'Division',
      allDivisions: 'All divisions',
      district: 'District',
      allDistricts: 'All districts',
      selectDivisionFirst: 'Select division first',
      upazila: 'Upazila',
      allUpazilas: 'All upazilas',
      selectDistrictFirst: 'Select district first',
      mouza: 'Mouza',
      allMouzas: 'All mouzas',
      selectUpazilaFirst: 'Select upazila first',
      noMouza: 'No mouza available',
      price: 'Price range (BDT)',
      anyPrice: 'Any price',
      size: 'Land size',
      anySize: 'Any size',
    },
    card: {
      verified: 'Verified',
      locationSr: 'Location',
      sizeSr: 'Land size',
      mouzaLabel: 'Mouza',
      viewDetails: 'View Details',
    },
    gallery: {
      aria: 'Property photos',
      prev: 'Previous photo',
      next: 'Next photo',
      photoOf: (i: number, total: number) => `${i} / ${total}`,
      showPhoto: (i: number) => `Show photo ${i}`,
    },
    details: {
      back: 'Back to listings',
      notFound: 'Listing not found or not approved yet.',
      descriptionHeading: 'About this land',
      verifiedBadge: 'Verified listing',
      pendingBadge: 'Verification in progress',
      mouzaLabel: 'Mouza',
      factsHeading: 'Key details',
      price: 'Price',
      landSize: 'Land size',
      decimalSub: (n: number) => `${n} decimal`,
      owner: 'Owner',
      ownerSub: 'Name as per Khatian',
      possession: 'Possession',
      possessionSub: 'Handover status',
      landType: 'Land type',
      landTypeSub: 'Recorded class',
      mouza: 'Mouza',
      mapHeading: 'Location & Google Maps',
      mapLabel: (mouza: string) => `Google Maps · Mouza ${mouza}`,
      mapPlaceholder: 'Map embed placeholder (optional)',
      mapApproxNote: 'Pin shows approximate location',
      openInMaps: 'Open in Google Maps',
      askingPrice: 'Asking price',
      dagNo: 'Dag no.',
      khatianNo: 'Khatian no.',
      unlockBtn: 'Unlock documents',
      quickContact: {
        title: 'Quick contact',
        hotlineLabel: 'Seller hotline',
        replyLabel: 'Reply time',
        replyValue: 'Usually within 2 hours',
        verifyLabel: 'Verification',
        verifyValue: 'Preliminarily reviewed',
      },
      oneTime: 'one-time',
      planSubtitle: 'Pick a plan to unlock Khatian, Dag & Deed PDFs',
      securePaymentNote: 'Secure payment · One-time payment for session access',
      basicFeatures: ["Owner's phone number", 'Khatian & Dag scans', 'Map link'],
      fullFeatures: [
        'Phone, Khatian & Dag',
        'Registered Deed (PDF)',
        'Warishan certificate',
        'Court order (if applicable)',
      ],
    },
    locked: {
      heading: 'Documents & owner contact',
      locked: 'Locked',
      unlockedBadge: 'Unlocked (Demo)',
      unlockedBasicBadge: 'Basic Unlocked (BDT 300)',
      unlockedFullBadge: 'Full Unlocked (BDT 500)',
      simulatedBanner: (amount: number) =>
        `Payment simulated (BDT ${amount}). Selected documents and owner contact are now unlocked for this session.`,
      selectPlanLabel: 'Choose a document unlock slot',
      plans: {
        basic: {
          title: 'Basic Document Pack',
          priceLabel: 'BDT 300',
          badge: 'Quick check',
          desc: "Owner's phone number, Khatian & Dag / Plot map",
          cta: 'Pay 300 BDT to Unlock Basic',
        },
        full: {
          title: 'Complete Document Pack',
          priceLabel: 'BDT 500',
          badge: 'Most popular',
          desc: 'Phone, Khatian, Dag, Registered Deed & Warishan / Court order',
          cta: 'Pay 500 BDT to Unlock All Docs',
        },
      },
      upgradeBanner: 'Upgrade for BDT 200 more to unlock the Registered Deed and Warishan / Court order.',
      upgradeBtn: 'Upgrade for BDT 200',
      lockedDocTag: 'Full pack (BDT 500)',
      docs: [
        'Khatian (Record of Rights)',
        'Dag / Plot map',
        'Registered Deed (Dolil)',
        'Warishan certificate / Court order',
      ],
      pdfMeta: (dag: string) => `${dag} · PDF · 2.4 MB`,
      downloadPdf: 'PDF',
      overlayTitle: "Unlock Owner's Phone Number & Official PDF Documents (Khatian, Dag, Deed)",
      payBtn: 'Pay to Unlock & Download',
      trustSignedIn: 'bKash, Nagad & cards · One-time payment',
      trustSignedOut: 'Sign in required · bKash, Nagad & cards',
      unlockedBanner: (amount: number) =>
        `Payment complete (BDT ${amount}). Documents and owner contact are unlocked.`,
      linksExpiryNote: 'For security, download links are valid for 10 minutes',
      reloadLinks: 'Get fresh links',
      openPdf: 'Open',
      loadPaymentsError: 'Could not load payment info. Please try again.',
      paymentsLoading: 'Loading payment info…',
      unlockError: 'Could not unlock documents. Please try again.',
      phoneUnavailable: 'Phone not provided',
      docsPreparing: 'Generating secure download links…',
      payment: {
        title: 'Complete payment',
        subtitle:
          'Choose a plan and payment method. Documents and owner contact unlock immediately after payment.',
        listingLabel: 'Listing',
        planLabel: 'Plan',
        amountLabel: 'Amount',
        methodLabel: 'Payment method',
        bkash: 'bKash',
        nagad: 'Nagad',
        sandboxBadge: 'Sandbox (test)',
        sandboxNote:
          'This is a sandbox/test payment — no real money moves. Clicking below creates a test payment record and unlocks your documents immediately.',
        sandboxPayBtn: 'Confirm sandbox payment',
        manualNote: 'Send money to the number above, then enter the TrxID below.',
        manualNumberLabel: 'Send Money number',
        manualNumberMissing:
          'No merchant number configured on the server (NEXT_PUBLIC_PAYMENT_BKASH_NUMBER / _NAGAD_NUMBER).',
        txIdLabel: 'Transaction ID (TrxID)',
        txIdPlaceholder: 'e.g. 9F7A2C1B8D',
        submitBtn: 'Submit payment',
        submitting: 'Submitting…',
        successTitle: 'Payment complete',
        successDesc:
          'Your documents and the owner contact are unlocked. Close this dialog to view and download them.',
        successTx: (txId: string) => `TrxID: ${txId}`,
        closeBtn: 'Close',
        upgradePlanLabel: 'Upgrade to Complete pack',
        errMethod: 'Choose a payment method.',
        errTxShort: 'Enter a valid TrxID of at least 6 characters.',
        errAuth: 'Session expired — please sign in again.',
        errInvalid: 'Invalid details. Please try again.',
        errNotAvailable: 'This listing is not available for payment right now.',
        errDuplicateTx: 'This TrxID has already been used.',
        errAlreadyUnlocked: 'Documents for this listing are already unlocked.',
        errGeneric: 'Could not submit the payment. Please try again.',
      },
    },
    seller: {
      pageTitle: 'List your land',
      headingStart: 'List your',
      headingHighlight: 'land',
      pageDesc: 'Every listing is preliminarily reviewed against official land records before going live.',
      stepOf: (step: number) => `Step ${step} of 4`,
      stepLabels: ['Identity', 'Location', 'Photos', 'Documents'],
      prevBtn: 'Previous step',
      nextBtn: 'Next step',
      ownerHint: 'Enter the exact name as printed on the Khatian',
      step1Title: 'Basic info & identity',
      step1Desc: 'Owner details exactly as they appear on the Khatian and NID.',
      ownerLabel: 'Owner name',
      ownerPlaceholder: 'e.g. Md. Rafiqul Islam',
      nidLabel: 'Owner NID number',
      nidPlaceholder: '10 or 17 digit NID number',
      phoneLabel: 'Owner mobile number',
      phoneHint: 'Phone OTP verification is paused for now — you may enter a dummy or any mobile number.',
      phoneHintSent: 'OTP verification coming soon.',
      verifyOtpBtn: 'OTP coming soon',
      resendOtpBtn: 'Resend',
      priceLabel: 'Asking price (BDT)',
      sizeLabel: 'Land size',
      unitShatak: 'Shatak',
      unitAcre: 'Acre',
      possessionLabel: 'Possession status',
      titleLabel: 'Listing title (optional)',
      titlePlaceholder: 'e.g. Residential plot beside Dhaka–Aricha highway',
      descriptionLabel: 'Description (optional)',
      descriptionPlaceholder: 'Briefly describe the land, road access, boundaries, etc.',
      step2Title: 'Location',
      step2Desc: 'Where the land is recorded, down to the Mouza. Google Maps pin is optional.',
      districtLabel: 'District',
      districtPlaceholder: 'Select district',
      upazilaLabel: 'Upazila',
      upazilaPlaceholder: 'Select upazila',
      upazilaSelectFirst: 'Select district first',
      mouzaLabel: 'Mouza',
      mouzaPlaceholder: 'e.g. Ashulia',
      dagLabel: 'Dag no.',
      dagPlaceholder: 'e.g. RS 1123',
      khatianLabel: 'Khatian no.',
      khatianPlaceholder: 'e.g. CS 448',
      mapLabel: 'Google Maps link (optional)',
      mapHint: 'Drop a pin on the plot in Google Maps and paste the share link.',
      step3Title: 'Property photos',
      step3Desc: 'Upload clear photos showing the plot, road access, and surroundings. Buyers see these first.',
      step4Title: 'Documents (PDF)',
      step4Desc:
        'Buyers pay to download these records. Only upload public documents legally permitted for sale or mutation.',
      saveDraft: 'Save draft',
      submitBtn: 'Submit for Admin Approval',
      submittedTitle: 'Submitted for admin approval',
      submittedDesc:
        "Our team will review your Khatian, Dag and Deed records. You'll receive an SMS once your listing goes live.",
      addAnother: 'Add another listing',
      submitting: 'Uploading files and submitting…',
      submitError: 'Could not submit the listing. Check your connection and Cloudinary setup, then try again.',
      submitPermissionError:
        'Could not submit the listing — database permission denied. Firestore security rules are not up to date; please contact the administrator.',
      requiredFields: 'Please fill in all required fields correctly.',
      photosRequired: 'Please upload at least one property photo.',
      docsRequired: 'Please upload at least one document (PDF).',
    },
    upload: {
      dropTitle: 'Drag & drop files here',
      dropHint: 'Upload Khatian, Dag, Deed, Warishan or Court order (PDF only, Max 25MB)',
      legalNote: 'Do not upload restricted or confidential government documents.',
      browse: 'Browse files',
      ariaInput: 'Upload PDF documents',
      skippedErr: (n: number) => `${n} file(s) skipped — PDF only, max 25MB.`,
      listAria: 'Uploaded documents',
      selected: 'Selected',
      removeAria: (name: string) => `Remove ${name}`,
    },
    photoUpload: {
      dropTitle: 'Drag & drop land photos here',
      dropHint: 'JPG, PNG or WebP (up to 10 photos, max 5MB each)',
      browse: 'Browse photos',
      ariaInput: 'Upload property photos',
      skippedErr: (n: number) => `${n} photo(s) skipped — JPG/PNG/WebP only, max 5MB, up to 10 total.`,
      coverBadge: 'Cover',
      countLabel: (count: number) => `${count} / 10 photos selected`,
      removeAria: (name: string) => `Remove ${name}`,
      listAria: 'Selected property photos',
    },
    admin: {
      title: 'Admin Dashboard',
      titlePrefix: 'Admin',
      titleHighlight: 'Dashboard',
      desc: 'Review every listing carefully — inspect documents, verify records, then publish live.',
      reportBtn: 'Report',
      newListingBtn: 'New listing',
      exportBtn: 'Export',
      refreshBtn: 'Refresh',
      queueTitle: 'Listing Review Queue',
      lastUpdated: (time: string) => `Last updated: ${time}`,
      statTotal: 'Total Listings',
      statPending: 'Pending Review',
      statApproved: 'Approved',
      statRejected: 'Rejected',
      searchPlaceholder: 'Search by listing ID, owner name, or location...',
      filterAllDistricts: 'All districts',
      filterAll: 'All',
      summaryAria: 'Status summary',
      colId: 'Listing ID',
      colOwner: 'Owner',
      colLocation: 'Location',
      colSubmitted: 'Submitted',
      colDocs: 'Documents',
      colStatus: 'Status',
      colActions: 'Actions',
      filesChip: (n: number) => `${n} ${n === 1 ? 'file' : 'files'}`,
      viewDocsAria: (id: string) => `Inspect documents for ${id}`,
      approve: 'Approve',
      reject: 'Reject',
      loading: 'Loading queue…',
      loadError: 'Could not load listings. Check admin permissions and your connection.',
      retry: 'Try again',
      empty: 'No listings submitted yet.',
      emptyFiltered: 'No listings match these filters.',
      actionError: 'Could not update the status. Please try again.',
      statusPending: 'Pending',
      statusApproved: 'Approved',
      statusRejected: 'Rejected',
      docsCount: (n: number) => `${n}`,
      phoneLabel: 'Phone',
      mouzaLabel: 'Mouza',
      noDocs: 'No documents attached.',
      tabListings: 'Listings',
      tabPayments: 'Payments',
      paymentsTitle: 'Payment Records',
      paymentsDesc:
        'Buyer payment details. No approval needed — documents unlock as soon as a payment is made.',
      paymentsLoading: 'Loading payments…',
      paymentsLoadError: 'Could not load payments. Check admin permissions and your connection.',
      paymentsEmpty: 'No payments submitted yet.',
      paymentsEmptyFiltered: 'No payments match these filters.',
      paymentsSearch: 'Search by buyer, listing ID or TrxID...',
      colBuyer: 'Buyer',
      colListing: 'Listing',
      colAmount: 'Amount',
      colMethod: 'Method',
      colTrx: 'TrxID',
      colDate: 'Date',
      payStatusPending: 'Pending',
      payStatusVerified: 'Completed',
      payStatusRejected: 'Rejected',
      sandboxBadge: 'Sandbox',
      manualBadge: 'Manual',
      buyerFallback: 'Buyer',
      review: {
        title: 'Inspect Listing & Documents',
        subtitle: 'Verify owner info, photos, and submitted PDF documents before approving.',
        detailsHeading: 'Owner & Land Information',
        photosHeading: 'Land Photos',
        docsHeading: 'Attached Documents (PDF)',
        docsLoading: 'Generating secure links…',
        docsErrorPrefix: 'Could not generate secure links:',
        docsFallbackHint: 'Once FIREBASE_ADMIN_* and Cloudinary credentials are configured on the server, PDFs will open directly here.',
        docsExpiryNote: 'For security, each signed link remains valid for 10 minutes.',
        openDoc: 'Open',
        downloadDoc: 'Download',
        nidLabel: 'NID no.',
        priceLabel: 'Asking price',
        sizeLabel: 'Land size',
        possessionLabel: 'Possession',
        dagLabel: 'Dag no.',
        khatianLabel: 'Khatian no.',
        mapsLabel: 'Google Maps',
        openMap: 'Open map',
        descriptionLabel: 'Description',
        approveBtn: 'Verified — Approve',
        rejectBtn: 'Reject',
        closeBtn: 'Close',
      },
    },
  },
} as const

type LanguageContextValue = {
  lang: Lang
  setLang: (lang: Lang) => void
  toggleLang: () => void
  t: (typeof COPY)[Lang]
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('bn')

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved === 'bn' || saved === 'en') {
        setLangState(saved)
      }
    } catch {
      // ignore storage errors
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((next: Lang) => {
    setLangState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // ignore storage errors
    }
  }, [])

  const toggleLang = useCallback(() => {
    setLang(lang === 'bn' ? 'en' : 'bn')
  }, [lang, setLang])

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      t: COPY[lang],
    }),
    [lang, setLang, toggleLang],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) {
    throw new Error('useLanguage must be used inside a <LanguageProvider>.')
  }
  return ctx
}
