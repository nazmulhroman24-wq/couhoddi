export const INFO_SLUGS = [
  'pricing',
  'faq',
  'contact',
  'refund-policy',
  'terms',
  'privacy',
  'disclaimer',
] as const

export type InfoSlug = (typeof INFO_SLUGS)[number]

export type InfoSection = {
  heading: string
  paragraphs?: string[]
  bullets?: string[]
}

export type InfoContent = {
  title: string
  intro: string
  sections: InfoSection[]
}

export function isInfoSlug(value: string): value is InfoSlug {
  return (INFO_SLUGS as readonly string[]).includes(value)
}

export const INFO_PAGES: Record<InfoSlug, Record<'bn' | 'en', InfoContent>> = {
  pricing: {
    bn: {
      title: 'মূল্য তালিকা',
      intro:
        'চৌহদ্দিতে লিস্টিং ব্রাউজ করা ফ্রি। মালিকের ফোন নম্বর ও অফিসিয়াল নথি আনলক করতে এককালীন প্যাকেজ বেছে নিন।',
      sections: [
        {
          heading: 'বেসিক প্যাক — ৳৩০০',
          bullets: [
            'মালিকের ফোন নম্বর',
            'খতিয়ান ও দাগের স্ক্যান (প্রথম ২টি নথি)',
            'দাগ ও খতিয়ান নম্বর',
            'একবার পেমেন্টে এই লিস্টিংয়ের জন্য আনলক',
          ],
        },
        {
          heading: 'পূর্ণাঙ্গ প্যাক — ৳৫০০',
          bullets: [
            'মালিকের ফোন নম্বর, খতিয়ান ও দাগ',
            'নিবন্ধিত দলিল (PDF)',
            'ওয়ারিশান সনদ / কোর্টের আদেশ (যদি থাকে)',
            'এই লিস্টিংয়ের সব নথি',
          ],
        },
        {
          heading: 'বেসিক থেকে আপগ্রেড — ৳২০০',
          paragraphs: [
            'বেসিক প্যাক নেওয়ার পর বাকি নথিগুলো দেখতে অতিরিক্ত ৳২০০ দিয়ে পূর্ণাঙ্গ প্যাকে আপগ্রেড করুন — মোট খরচ ৳৫০০।',
          ],
        },
        {
          heading: 'জেনে রাখুন',
          bullets: [
            'প্রতিটি লিস্টিংয়ের প্যাকেজ আলাদা — এক লিস্টিংয়ে কেনা আনলক অন্য লিস্টিংয়ে প্রযোজ্য নয়।',
            'নিরাপত্তার স্বার্থে ডাউনলোড লিংক সীমিত সময়ের জন্য বৈধ; মেয়াদ শেষ হলে নতুন লিংক নেওয়া যায়।',
            'ডেভেলপমেন্ট পরিবেশে স্যান্ডবক্স/ডেমো পেমেন্ট চালু থাকতে পারে, যেখানে কোনো আসল টাকা কাটে না।',
          ],
        },
      ],
    },
    en: {
      title: 'Pricing',
      intro:
        'Browsing listings on Couhoddi is free. Choose a one-time package to unlock the owner’s phone number and official documents.',
      sections: [
        {
          heading: 'Basic Pack — BDT 300',
          bullets: [
            'Owner’s phone number',
            'Khatian and Dag scans (first 2 documents)',
            'Dag and Khatian numbers',
            'Unlocks for this listing with a one-time payment',
          ],
        },
        {
          heading: 'Full Pack — BDT 500',
          bullets: [
            'Owner’s phone number, Khatian and Dag',
            'Registered Deed (PDF)',
            'Warishan certificate / court order (if available)',
            'All documents for this listing',
          ],
        },
        {
          heading: 'Upgrade from Basic — BDT 200',
          paragraphs: [
            'After buying the Basic pack, pay an additional BDT 200 to upgrade to the Full pack and unlock the remaining documents — BDT 500 in total.',
          ],
        },
        {
          heading: 'Good to know',
          bullets: [
            'Packages are per listing — an unlock bought for one listing does not apply to another.',
            'Download links are time-limited for security; you can request fresh links after they expire.',
            'Sandbox/demo payments may be enabled in development, where no real money is charged.',
          ],
        },
      ],
    },
  },

  faq: {
    bn: {
      title: 'প্রশ্নোত্তর',
      intro: 'চৌহদ্দি ব্যবহার, পেমেন্ট ও নথি আনলক নিয়ে সাধারণ প্রশ্নের উত্তর।',
      sections: [
        {
          heading: 'চৌহদ্দি কী?',
          paragraphs: [
            'চৌহদ্দি বাংলাদেশে জমি কেনাবেচার জন্য একটি দ্বিভাষিক প্ল্যাটফর্ম। এখানে যাচাইকৃত নথিসহ লিস্টিং দেখা যায় এবং মালিকের সাথে সরাসরি যোগাযোগ করা যায়। চৌহদ্দি নিজে জমি বিক্রি করে না।',
          ],
        },
        {
          heading: 'লিস্টিং দেখতে কি সাইন ইন প্রয়োজন?',
          paragraphs: [
            'কিছু ফিচার — যেমন ফিল্টার, বিস্তারিত তথ্য দেখা ও নথি আনলক — ব্যবহার করতে গুগল অ্যাকাউন্ট দিয়ে সাইন ইন করতে হয়।',
          ],
        },
        {
          heading: 'নথি আনলক কীভাবে কাজ করে?',
          paragraphs: [
            'বেসিক (৳৩০০) বা পূর্ণাঙ্গ (৳৫০০) প্যাক পেমেন্ট করলে মালিকের ফোন নম্বর, দাগ-খতিয়ান নম্বর ও সংশ্লিষ্ট PDF-এর ডাউনলোড লিংক আনলক হয়। নিরাপত্তার স্বার্থে ডাউনলোড লিংক সীমিত সময়ের জন্য বৈধ থাকে।',
          ],
        },
        {
          heading: 'নথি কি সরকারিভাবে যাচাইকৃত?',
          paragraphs: [
            'প্রতিটি লিস্টিং প্রকাশের আগে প্রাথমিকভাবে যাচাই করা হয়। তবে চূড়ান্ত বৈধতা অবশ্যই উকিল অথবা সরকারি ভূমি অফিসে যাচাই করুন।',
          ],
        },
        {
          heading: 'পেমেন্ট সফল হলেও নথি না খুললে কী করব?',
          paragraphs: [
            'পেজটি রিফ্রেশ করুন বা নতুন ডাউনলোড লিংক নিন। সমস্যা থাকলে লিস্টিং আইডি ও পেমেন্টের TrxID নিয়ে সহায়তা টিমের সাথে যোগাযোগ করুন।',
          ],
        },
        {
          heading: 'জমি বিক্রি করতে চাইলে কী করব?',
          paragraphs: [
            'গুগল অ্যাকাউন্ট দিয়ে সাইন ইন করে “জমি বিক্রি করুন” পেজ থেকে ৪টি ধাপে তথ্য, ছবি ও PDF জমা দিন। অ্যাডমিন অনুমোদনের পর লিস্টিং প্রকাশিত হবে।',
          ],
        },
        {
          heading: 'রিফান্ড নীতি কী?',
          paragraphs: [
            'ডিজিটাল নথি পেমেন্টের সাথে সাথে আনলক হওয়ায় সাধারণভাবে তা ফেরতযোগ্য নয়। ডুপ্লিকেট পেমেন্ট বা টেকনিক্যাল সমস্যার ক্ষেত্রে রিফান্ড নীতি প্রযোজ্য।',
          ],
        },
      ],
    },
    en: {
      title: 'FAQ',
      intro: 'Answers to common questions about using Couhoddi, payments and document unlocks.',
      sections: [
        {
          heading: 'What is Couhoddi?',
          paragraphs: [
            'Couhoddi is a bilingual platform for buying and selling land in Bangladesh. You can browse listings with verified documents and contact the owner directly. Couhoddi does not sell land itself.',
          ],
        },
        {
          heading: 'Do I need to sign in to view listings?',
          paragraphs: [
            'Some features — such as filters, full details and unlocking documents — require signing in with a Google account.',
          ],
        },
        {
          heading: 'How does document unlocking work?',
          paragraphs: [
            'Buying the Basic (BDT 300) or Full (BDT 500) pack unlocks the owner’s phone number, Dag/Khatian numbers and download links for the relevant PDFs. Download links remain valid for a limited time for security.',
          ],
        },
        {
          heading: 'Are documents verified by the government?',
          paragraphs: [
            'Every listing is reviewed before publishing. However, you must confirm final legal validity with a lawyer or the government land office.',
          ],
        },
        {
          heading: 'What if payment succeeds but documents do not unlock?',
          paragraphs: [
            'Refresh the page or request fresh download links. If the issue persists, contact support with the listing ID and payment TrxID.',
          ],
        },
        {
          heading: 'How do I sell land?',
          paragraphs: [
            'Sign in with Google and submit details, photos and PDFs in 4 steps from the “Sell Land” page. The listing goes live after admin approval.',
          ],
        },
        {
          heading: 'What is the refund policy?',
          paragraphs: [
            'Because digital documents unlock immediately, they are generally non-refundable. The refund policy applies to duplicate payments or technical failures.',
          ],
        },
      ],
    },
  },

  contact: {
    bn: {
      title: 'যোগাযোগ',
      intro: 'প্রশ্ন, সমস্যা বা রিপোর্টের জন্য আমাদের সাথে যোগাযোগ করুন।',
      sections: [
        {
          heading: 'দ্রুত সহায়তার জন্য প্রস্তুত রাখুন',
          bullets: [
            'লিস্টিং সংক্রান্ত সমস্যায় লিস্টিং আইডি (যেমন CH-12345678)',
            'পেমেন্ট সংক্রান্ত সমস্যায় পেমেন্টের তারিখ, মাধ্যম ও TrxID',
            'অ্যাকাউন্ট সংক্রান্ত সমস্যায় সাইন-ইন করা ইমেইল',
          ],
        },
        {
          heading: 'রিপোর্ট ও অভিযোগ',
          paragraphs: [
            'ভুয়া বা বিভ্রান্তিকর লিস্টিং, অননুমোদিত কনটেন্ট বা নিরাপত্তা সংক্রান্ত বিষয় দেখলে লিস্টিং আইডিসহ আমাদের জানান।',
          ],
        },
      ],
    },
    en: {
      title: 'Contact',
      intro: 'Reach out to us for questions, issues or reports.',
      sections: [
        {
          heading: 'Keep these ready for faster support',
          bullets: [
            'Listing ID (e.g. CH-12345678) for listing issues',
            'Payment date, method and TrxID for payment issues',
            'The email you signed in with for account issues',
          ],
        },
        {
          heading: 'Reports and complaints',
          paragraphs: [
            'If you see a fake or misleading listing, unauthorized content or a security concern, let us know with the listing ID.',
          ],
        },
      ],
    },
  },

  'refund-policy': {
    bn: {
      title: 'রিফান্ড নীতি',
      intro:
        'ডিজিটাল নথি ও মালিকের যোগাযোগের তথ্য পেমেন্টের সাথে সাথে আনলক হয়। এই নীতিতে রিফান্ডের শর্ত ও পদ্ধতি বর্ণনা করা হয়েছে।',
      sections: [
        {
          heading: 'সাধারণ নীতি',
          paragraphs: [
            'পেমেন্ট সম্পন্ন হলে ডিজিটাল নথি (PDF), দাগ-খতিয়ান নম্বর ও মালিকের ফোন নম্বর তাৎক্ষণিকভাবে আনলক হয়। এসব ডিজিটাল কনটেন্ট ব্যবহারের পর সাধারণভাবে ফেরতযোগ্য নয়।',
          ],
        },
        {
          heading: 'কখন রিফান্ড বিবেচনা করা হয়',
          bullets: [
            'একই লিস্টিংয়ে একই পেমেন্ট দুইবার রেকর্ড হলে (ডুপ্লিকেট পেমেন্ট)',
            'টেকনিক্যাল ত্রুটির কারণে পেমেন্ট হওয়ার পরও নথি আনলক না হলে এবং সহায়তা টিম সমস্যা সমাধান করতে না পারলে',
            'প্রযুক্তিগত কারণে ভুল পরিমাণ চার্জ হলে',
          ],
        },
        {
          heading: 'আবেদনের পদ্ধতি',
          paragraphs: [
            'লিস্টিং আইডি, পেমেন্টের তারিখ, মাধ্যম ও TrxID সহ সহায়তা টিমের কাছে আবেদন করুন। যাচাই শেষে অনুমোদিত রিফান্ড মূল পেমেন্ট মাধ্যমেই ফেরত দেওয়ার চেষ্টা করা হয়।',
          ],
        },
        {
          heading: 'স্যান্ডবক্স / ডেমো পেমেন্ট',
          paragraphs: [
            'ডেভেলপমেন্ট বা টেস্ট পরিবেশে নেওয়া স্যান্ডবক্স পেমেন্টে কোনো বাস্তব লেনদেন হয় না, তাই এগুলোর জন্য রিফান্ড প্রযোজ্য নয়।',
          ],
        },
      ],
    },
    en: {
      title: 'Refund Policy',
      intro:
        'Digital documents and the owner’s contact details unlock immediately after payment. This policy explains when refunds may apply and how to request one.',
      sections: [
        {
          heading: 'General policy',
          paragraphs: [
            'Once payment completes, digital documents (PDFs), Dag/Khatian numbers and the owner’s phone number are unlocked instantly. Such digital content is generally non-refundable after use.',
          ],
        },
        {
          heading: 'When a refund may be considered',
          bullets: [
            'The same payment is recorded twice for the same listing (duplicate payment)',
            'Payment succeeded but documents did not unlock due to a technical fault, and support cannot resolve it',
            'An incorrect amount was charged due to a technical error',
          ],
        },
        {
          heading: 'How to request',
          paragraphs: [
            'Contact support with the listing ID, payment date, method and TrxID. After verification, approved refunds are returned through the original payment method where possible.',
          ],
        },
        {
          heading: 'Sandbox / demo payments',
          paragraphs: [
            'Sandbox payments made in development or test environments do not involve real money and are not eligible for refunds.',
          ],
        },
      ],
    },
  },

  terms: {
    bn: {
      title: 'শর্তাবলী',
      intro:
        'চৌহদ্দি ব্যবহার করার মাধ্যমে আপনি নিচের শর্তাবলীতে সম্মত হচ্ছেন। প্ল্যাটফর্ম ব্যবহারের আগে শর্তগুলো পড়ে নিন।',
      sections: [
        {
          heading: 'প্ল্যাটফর্মের ভূমিকা',
          paragraphs: [
            'চৌহদ্দি শুধু তথ্য ও যোগাযোগের প্ল্যাটফর্ম। এটি জমির মালিক, ক্রেতা বা কোনো লেনদেনের পক্ষ নয়। জমি বিক্রির চুক্তি ও অর্থ লেনদেন সরাসরি ক্রেতা-বিক্রেতার মধ্যে সম্পন্ন হয়।',
          ],
        },
        {
          heading: 'অ্যাকাউন্ট ও নিরাপত্তা',
          bullets: [
            'সঠিক ও হালনাগাদ তথ্য দিয়ে অ্যাকাউন্ট তৈরি করতে হবে।',
            'অ্যাকাউন্টের মাধ্যমে করা সব কার্যক্রমের দায় ব্যবহারকারীর।',
            'অন্যের অ্যাকাউন্ট ব্যবহার বা অনুমতি ছাড়া প্রবেশ নিষিদ্ধ।',
          ],
        },
        {
          heading: 'লিস্টিং ও নথি',
          bullets: [
            'জমা দেওয়া তথ্য ও নথির সঠিকতা ও বৈধতার দায় সেলারের।',
            'ভুয়া, বিভ্রান্তিকর বা বেআইনি কনটেন্ট যুক্ত করা নিষিদ্ধ।',
            'যেকোনো লিস্টিং যাচাই, অনুমোদন, বাতিল বা সরানোর অধিকার প্ল্যাটফর্ম সংরক্ষণ করে।',
          ],
        },
        {
          heading: 'পেমেন্ট ও নথি ব্যবহার',
          bullets: [
            'প্যাকেজ ও মূল্য “মূল্য তালিকা” অনুযায়ী প্রযোজ্য; এক লিস্টিংয়ের আনলক শুধু সেই লিস্টিংয়েই বৈধ।',
            'আনলক করা নথি শুধু ব্যক্তিগত যাচাইয়ের জন্য — পুনর্বিতরণ, প্রকাশ বা বাণিজ্যিক ব্যবহার নিষিদ্ধ।',
          ],
        },
        {
          heading: 'দায়সীমা',
          paragraphs: [
            'নথির চূড়ান্ত বৈধতা যাচাই ও জমি সংক্রান্ত সিদ্ধান্তের দায় ব্যবহারকারীর। প্রযোজ্য আইনের সাপেক্ষে প্ল্যাটফর্ম কোনো পরোক্ষ বা প্রত্যক্ষ ক্ষতির দায় বহন করে না।',
          ],
        },
        {
          heading: 'শর্ত পরিবর্তন',
          paragraphs: [
            'প্রয়োজনে শর্তাবলী যেকোনো সময় হালনাগাদ করা হতে পারে। গুরুত্বপূর্ণ পরিবর্তন প্ল্যাটফর্মে জানানো হবে।',
          ],
        },
      ],
    },
    en: {
      title: 'Terms & Conditions',
      intro:
        'By using Couhoddi you agree to the terms below. Please read them before using the platform.',
      sections: [
        {
          heading: 'Role of the platform',
          paragraphs: [
            'Couhoddi is an information and communication platform only. It is not a party to any land sale, buyer or transaction. Sale agreements and payments take place directly between buyer and seller.',
          ],
        },
        {
          heading: 'Account & security',
          bullets: [
            'You must provide accurate and up-to-date information when creating an account.',
            'You are responsible for all activity performed through your account.',
            'Using someone else’s account or accessing it without permission is prohibited.',
          ],
        },
        {
          heading: 'Listings & documents',
          bullets: [
            'The seller is responsible for the accuracy and legality of submitted information and documents.',
            'Fake, misleading or illegal content is prohibited.',
            'The platform reserves the right to review, approve, reject or remove any listing.',
          ],
        },
        {
          heading: 'Payments & document use',
          bullets: [
            'Packages and prices follow the Pricing page; an unlock is valid only for the listing it was purchased for.',
            'Unlocked documents are for personal verification only — redistribution, publication or commercial use is prohibited.',
          ],
        },
        {
          heading: 'Limitation of liability',
          paragraphs: [
            'You are responsible for final verification of documents and land-related decisions. To the extent permitted by applicable law, the platform is not liable for any direct or indirect loss.',
          ],
        },
        {
          heading: 'Changes to terms',
          paragraphs: [
            'These terms may be updated at any time. Significant changes will be communicated on the platform.',
          ],
        },
      ],
    },
  },

  privacy: {
    bn: {
      title: 'প্রাইভেসি পলিসি',
      intro:
        'আপনার ব্যক্তিগত তথ্য কীভাবে সংগ্রহ, ব্যবহার ও সুরক্ষিত রাখা হয় তা এই নীতিতে ব্যাখ্যা করা হয়েছে।',
      sections: [
        {
          heading: 'আমরা কী তথ্য সংগ্রহ করি',
          bullets: [
            'গুগল সাইন-ইন থেকে নাম, ইমেইল ও প্রোফাইল ছবি',
            'সেলারের দেওয়া মালিকের নাম, ফোন নম্বর, NID, দাগ-খতিয়ান নম্বর, জমির তথ্য, ছবি ও PDF',
            'পেমেন্ট রেকর্ড — পরিমাণ, মাধ্যম, TrxID ও সময়',
            'সেবা ব্যবহারের সাধারণ লগ ও অ্যানালিটিক্স তথ্য',
          ],
        },
        {
          heading: 'তথ্য কীভাবে ব্যবহার করা হয়',
          bullets: [
            'লিস্টিং যাচাই, অনুমোদন ও প্রকাশের জন্য',
            'পেমেন্ট প্রক্রিয়া ও নথি আনলকের জন্য',
            'সহায়তা, নিরাপত্তা ও প্রতারণা প্রতিরোধের জন্য',
            'প্ল্যাটফর্মের কার্যকারিতা উন্নয়নের জন্য',
          ],
        },
        {
          heading: 'তথ্য কারা দেখতে পারে',
          bullets: [
            'অনুমোদিত লিস্টিংয়ের পাবলিক তথ্য (ছবি, দাম, মৌজা ইত্যাদি) সবার জন্য উন্মুক্ত।',
            'মালিকের ফোন নম্বর, NID, দাগ-খতিয়ান ও PDF শুধু লিস্টিং মালিক, অ্যাডমিন এবং পেমেন্ট করা ক্রেতা নির্দিষ্ট সীমিত সময়ের নিরাপদ লিংকের মাধ্যমে দেখতে পারেন।',
            'সেবা পরিচালনার জন্য Firebase (Auth/Firestore), Cloudinary (ফাইল স্টোরেজ) ও Vercel (হোস্টিং)-এর মতো সেবা প্রদানকারীর সাথে ডেটা প্রক্রিয়াকরণ হতে পারে।',
          ],
        },
        {
          heading: 'সংরক্ষণ ও নিরাপত্তা',
          paragraphs: [
            'আমরা Firestore security rules, সার্ভার-সাইড যাচাই ও সীমিত সময়ের signed ডাউনলোড লিংক ব্যবহার করি। তবে ইন্টারনেটে কোনো পদ্ধতিই শতভাগ নিরাপদ নয়।',
          ],
        },
        {
          heading: 'আপনার অধিকার',
          paragraphs: [
            'আপনার তথ্য সংশোধন, মুছে ফেলা বা অ্যাকাউন্ট বন্ধ করার অনুরোধ করতে সহায়তা টিমের সাথে যোগাযোগ করুন।',
          ],
        },
      ],
    },
    en: {
      title: 'Privacy Policy',
      intro:
        'This policy explains how your personal information is collected, used and protected.',
      sections: [
        {
          heading: 'Information we collect',
          bullets: [
            'Name, email and profile photo from Google sign-in',
            'Owner name, phone number, NID, Dag/Khatian numbers, land details, photos and PDFs submitted by sellers',
            'Payment records — amount, method, TrxID and time',
            'Basic usage logs and analytics information',
          ],
        },
        {
          heading: 'How we use information',
          bullets: [
            'To review, approve and publish listings',
            'To process payments and unlock documents',
            'For support, security and fraud prevention',
            'To improve platform functionality',
          ],
        },
        {
          heading: 'Who can see information',
          bullets: [
            'Public details of approved listings (photos, price, mouza, etc.) are visible to everyone.',
            'The owner’s phone number, NID, Dag/Khatian and PDFs are visible only to the listing owner, admins, and paying buyers through secure, time-limited links.',
            'Data may be processed by service providers such as Firebase (Auth/Firestore), Cloudinary (file storage) and Vercel (hosting) to operate the service.',
          ],
        },
        {
          heading: 'Retention & security',
          paragraphs: [
            'We use Firestore security rules, server-side verification and time-limited signed download links. However, no method of transmission over the internet is completely secure.',
          ],
        },
        {
          heading: 'Your rights',
          paragraphs: [
            'Contact support to request correction or deletion of your information, or closure of your account.',
          ],
        },
      ],
    },
  },

  disclaimer: {
    bn: {
      title: 'ডিসক্লেইমার',
      intro:
        'চৌহদ্দিতে থাকা লিস্টিং, নথি ও তথ্য ব্যবহারের আগে নিচের বিষয়গুলো অবশ্যই বুঝে নিন।',
      sections: [
        {
          heading: 'স্বাধীন প্ল্যাটফর্ম',
          paragraphs: [
            'চৌহদ্দি কোনো সরকারি সংস্থা, ভূমি অফিস বা আইনি প্রতিষ্ঠান নয়। এটি ক্রেতা ও বিক্রেতার মধ্যে তথ্য ও যোগাযোগের মাধ্যম মাত্র।',
          ],
        },
        {
          heading: 'নথির যাচাই',
          paragraphs: [
            'লিস্টিংয়ে থাকা দাগ, খতিয়ান, দলিল, ওয়ারিশান সনদ ইত্যাদি সেলার কর্তৃক প্রদত্ত। প্ল্যাটফর্ম প্রকাশের আগে প্রাথমিক যাচাই করে, তবে এর মাধ্যমে নথির সরকারিভাবে যাচাই বা আইনি সত্যতা নিশ্চিত করা হয় না।',
          ],
        },
        {
          heading: 'চূড়ান্ত যাচাই আপনার দায়িত্বে',
          paragraphs: [
            'জমি কেনা, বিক্রি বা কোনো পেমেন্ট করার আগে উকিল, সাব-রেজিস্ট্রার ও সংশ্লিষ্ট ভূমি অফিসে নথির সর্বশেষ অবস্থা যাচাই করুন। চূড়ান্ত যাচাই ও আইনি পরামর্শ আপনার নিজ দায়িত্বে করতে হবে।',
          ],
        },
        {
          heading: 'দায়বদ্ধতা',
          paragraphs: [
            'প্ল্যাটফর্মের তথ্য বা নথির উপর ভরসা করে নেওয়া যেকোনো সিদ্ধান্ত বা লেনদেনের ফলে ক্ষতির দায় ব্যবহারকারীর নিজের; প্রযোজ্য আইনের সাপেক্ষে প্ল্যাটফর্ম দায়ী থাকবে না।',
          ],
        },
      ],
    },
    en: {
      title: 'Disclaimer',
      intro:
        'Please read the following before relying on any listing, document or information on Couhoddi.',
      sections: [
        {
          heading: 'An independent platform',
          paragraphs: [
            'Couhoddi is not a government body, land office or legal institution. It is only a medium for information and communication between buyers and sellers.',
          ],
        },
        {
          heading: 'Verification of documents',
          paragraphs: [
            'Dag, Khatian, deeds, Warishan certificates and other documents are provided by the seller. The platform performs a preliminary review before publishing, but this does not constitute government verification or legal authentication.',
          ],
        },
        {
          heading: 'Final verification is your responsibility',
          paragraphs: [
            'Before buying, selling or making any payment, verify the latest status of the documents with a lawyer, sub-registrar and the relevant land office. Final verification and legal advice are your own responsibility.',
          ],
        },
        {
          heading: 'Liability',
          paragraphs: [
            'Any decision or transaction based on information or documents on the platform is at the user’s own risk; to the extent permitted by law, the platform accepts no liability.',
          ],
        },
      ],
    },
  },
}
