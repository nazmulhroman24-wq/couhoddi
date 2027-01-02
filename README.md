# চৌহদ্দি (Couhoddi) — Land Listing Platform (Prototype)

বাংলাদেশের জমি কেনাবেচার দ্বিভাষিক (বাংলা/English) প্ল্যাটফর্ম — জেলা/উপজেলা/মৌজা অনুযায়ী জমি খোঁজা, খতিয়ান-দলিল পেইড আনলক, সেলার লিস্টিং সাবমিশন ও অ্যাডমিন অ্যাপ্রুভাল।

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS v4 + shadcn (`base-nova`) + lucide-react
- Firebase Auth (Google) · Firestore · Firebase Admin SDK (server actions)
- Cloudinary (ফাইল স্টোরেজ: পাবলিক ছবি + প্রাইভেট PDF, signed upload/download)

## চালানোর নিয়ম

```bash
pnpm install
cp .env.example .env.local   # তারপর মানগুলো বসান
pnpm dev
```

## Environment Variables

| Variable | কোথায় পাবেন |
|---|---|
| `NEXT_PUBLIC_FIREBASE_*` | Firebase Console → Project settings → General → Your apps (Web) |
| `FIREBASE_ADMIN_PROJECT_ID` / `_CLIENT_EMAIL` / `_PRIVATE_KEY` | Firebase Console → Project settings → Service accounts → Generate new private key |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Cloudinary Console → Dashboard |
| `PAYMENT_MODE` / `NEXT_PUBLIC_PAYMENT_MODE` | `sandbox` (ডিফল্ট, টেস্ট পেমেন্ট) অথবা `manual` (বিকাশ/নগদ সেন্ড মানি + TrxID) |
| `NEXT_PUBLIC_PAYMENT_BKASH_NUMBER` / `NEXT_PUBLIC_PAYMENT_NAGAD_NUMBER` | শুধু `manual` মোডে দরকার — যে নম্বরে বায়ার সেন্ড মানি করবে |

> ⚠️ `FIREBASE_ADMIN_PRIVATE_KEY` অবশ্যই সম্পূর্ণ PEM হতে হবে (`-----BEGIN PRIVATE KEY-----` … `-----END PRIVATE KEY-----`), এক লাইনে লিখলে `\n` ব্যবহার করুন। `.env*` কখনো কমিট করবেন না।

## Firebase Console সেটআপ চেকলিস্ট

1. **Authentication → Sign-in method**: Google চালু করুন। Authorized domains-এ `localhost` ও প্রোডাকশন ডোমেইন যোগ করুন।
2. **Firestore Database** তৈরি করুন এবং `firestore.rules` পাবলিশ করুন:
   `firebase deploy --only firestore:rules` (বা Console → Rules-এ পেস্ট করুন)। **রুলস আপডেট করলে প্রতিবার আবার পাবলিশ করতে হবে** — পুরোনো রুলসে `payments` ক্লায়েন্ট থেকে লেখা যেত এবং `listings`-এ প্রাইভেট ফিল্ড ব্লক ছিল না।
   - আগের তৈরি লিস্টিংগুলোতে যদি `ownerPhone`/`docPaths` এখনো মেইন ডকুমেন্টে থাকে, একবার মাইগ্রেশন চালান: `pnpm migrate:private` (`.env.local`-এ Admin credentials থাকতে হবে)।
3. **Composite index** তৈরি করুন (Firestore → Indexes):
   - `listings`: `status` ASC + `createdAt` DESC
   - `payments`: `buyerUid` ASC + `listingId` ASC
4. **অ্যাডমিন বানানো**: Google দিয়ে একবার সাইন ইন করে `users/{uid}` ডকুমেন্টে `role: "admin"` সেট করুন (Console থেকে; রুলসে ইউজার নিজে admin হতে পারে না)।
5. **Firebase Storage চালু করার দরকার নেই** — ফাইল Cloudinary-তে যায়।

## Cloudinary সেটআপ

1. [cloudinary.com](https://cloudinary.com) → ফ্রি অ্যাকাউন্ট খুলুন (কার্ড লাগে না)।
2. Dashboard → **Programmable Media → Dashboard** থেকে **Cloud name**, **API Key**, **API Secret** কপি করে `.env.local`-এ বসান।
3. আপলোড প্রিসেট বানানোর দরকার নেই — সার্ভার অ্যাকশন Firebase ID টোকেন যাচাই করে signed upload ticket দেয়, ক্লায়েন্ট সরাসরি Cloudinary-তে ফাইল পাঠায়।
   - ছবি → `couhoddi/listings/{listingId}/images/...` (পাবলিক, URL `images[]`-এ সেভ হয়)
   - PDF → `couhoddi/listings/{listingId}/docs/...` (private raw asset, শুধু `public_id` `docPaths[]`-এ সেভ হয়; ক্রেতা সার্ভার-জেনারেটেড সময়সীমাবদ্ধ signed URL পায়)

## ডেটা মডেল (গোপনীয়তা)

- `listings/{listingId}` — **পাবলিক ডকুমেন্ট** (approved হলে যে কেউ পড়তে পারে): ছবি, দাম, মৌজা ইত্যাদি। এখানে `ownerPhone`, `ownerNid`, `docPaths`, `dagNo`, `khatianNo` কখনো রাখা হয় না (রুলসে ব্লক করা আছে)।
- `listings/{listingId}/private/info` — শুধু মালিক (pending অবস্থায়) ও অ্যাডমিন পড়তে পারে: `ownerPhone`, `ownerNid`, `docPaths` (Cloudinary private PDF-এর public ID), `dagNo`, `khatianNo`। দাগ ও খতিয়ান নম্বর শুধু পেমেন্টের পর সার্ভার অ্যাকশনের মাধ্যমে ক্রেতাকে দেখানো হয়।
- `payments/{paymentId}` — ক্লায়েন্ট সরাসরি লিখতে পারে না; শুধু সার্ভার অ্যাকশন (`app/actions/payments.ts`) Admin SDK দিয়ে লেখে। নতুন পেমেন্ট সরাসরি `verified` হিসেবে লেখা হয় (তাৎক্ষণিক আনলক), অ্যাডমিন শুধু তালিকা দেখতে পারে।

## পেমেন্ট ফ্লো (স্যান্ডবক্স / ম্যানুয়াল)

1. বায়ার প্ল্যান বেছে নেয়: বেসিক ৳৩০০ (প্রথম ২টি নথি + মালিকের ফোন), ফুল ৳৫০০ (সব নথি), অথবা বেসিক থেকে আপগ্রেড ৳২০০।
2. পেমেন্ট মোডালে পেমেন্ট নিশ্চিত করে → `payments`-এ সাথে সাথে `verified` রেকর্ড তৈরি হয় ও নথি আনলক হয় (কোনো অ্যাডমিন অনুমোদনের অপেক্ষা নেই)।
   - `sandbox`: কোনো আসল টাকা লাগে না; সার্ভার `SBX-...` টেস্ট TrxID বানায়।
   - `manual`: বায়ার বিকাশ/নগদে সেন্ড মানি করে TrxID দেয়।
3. অ্যাডমিন প্যানেল → **পেমেন্ট** ট্যাব → সব পেমেন্টের বিবরণ (বায়ার, লিস্টিং, পরিমাণ, মাধ্যম, TrxID, তারিখ) শুধু দেখতে পায়।
4. বায়ারের ডিটেইলস কার্ড সাথে সাথে আনলক হয় — সার্ভার মোট পেমেন্টের ভিত্তিতে tier ঠিক করে ১০ মিনিটের signed PDF লিংক দেয় (বেসিক ৳৩০০ = প্রথম ২টি নথি + ফোন, ফুল ৳৫০০ = সব নথি; বেসিক থেকে ৳২০০ আপগ্রেড)।

> স্যান্ডবক্স মোডে একই অ্যাকাউন্ট দিয়ে টেস্ট করতে: লিস্টিং ডিটেইলস → পেমেন্ট (স্যান্ডবক্স) → নিশ্চিত করুন → নথি সাথে সাথে আনলক।

## সার্চ, ফিল্টার ও পেজিনেশন (সার্ভার-সাইড)

- হোমপেজের লিস্টিং এখন সার্ভার থেকেই ফিল্টার, সর্ট ও পেজিনেট হয় (`lib/listings-server.ts` → `searchApprovedListingsServer`) — পুরো কালেকশন আর ব্রাউজারে পাঠানো হয় না।
- ফিল্টার/সর্ট/পেজের অবস্থা URL-এ থাকে, তাই লিংক শেয়ার করা যায়:
  `/?division=Dhaka&district=Dhaka&upazila=Savar&mouza=...&q=...&sort=price-asc&page=2`
  - `sort`: `newest` (ডিফল্ট) | `price-asc` | `price-desc`; প্রতি পাতায় ১২টি লিস্টিং।
- ফিল্টার ক্যাসকেড: বিভাগ → জেলা → উপজেলা → মৌজা। মৌজার অপশন সার্ভার থেকে নির্বাচিত উপজেলার অনুমোদিত লিস্টিং দেখে তৈরি হয়। অচেনা/বেমানান URL প্যারামিটার বাদ পড়ে (`normalizeListingSearch`)।
- সার্চ ও ব্রাউজিংয়ের জন্য সাইন-ইন লাগে না — শুধু নথি আনলক/পেমেন্ট, জমি জমা দেওয়া ও অ্যাডমিনের জন্য সাইন-ইন দরকার।
- কীওয়ার্ড সার্চ Firestore-এ নেই, তাই লোকেশন-ফিল্টার করা ফলাফলের উপর সার্ভারে (in-memory) ম্যাচ/সর্ট/পেজ হয়; এক কোয়েরিতে সর্বোচ্চ ৫০০ ডক সীমা (`MAX_FETCH`)। বড় ডেটাসেটে যেতে হলে `status + district/upazila/mouza + createdAt/price` কম্পোজিট ইনডেক্স বানিয়ে অর্ডারিং/পেজিং সরাসরি Firestore কোয়েরিতে নিতে হবে।

## বর্তমান অবস্থা

- ✅ আসল Firestore ডেটা: অনুমোদিত লিস্টিং লিস্ট, সেলার ফর্ম (Cloudinary-তে ছবি + PDF আপলোডসহ), অ্যাডমিন Approve/Reject + নথি রিভিউ।
- ✅ Cloudinary: signed direct upload (Admin Auth + listing ownership যাচাই + ফাইল টাইপ/সাইজ সীমা) ও প্রাইভেট PDF-এর জন্য সময়সীমাবদ্ধ signed download URL।
- ✅ পেমেন্ট: স্যান্ডবক্স/ম্যানুয়াল তাৎক্ষণিক আনলক (পেমেন্ট সম্পন্ন হলেই আসল নথি ও মালিকের ফোন আনলক), অ্যাডমিনের জন্য রিড-অনলি পেমেন্ট রেকর্ড ট্যাব।
- ✅ রাউটিং/SEO: `/`, `/listings/[id]`, `/sell`, `/admin`, তথ্য পেজ (`/[slug]`), sitemap, robots, 404।
- ✅ সার্ভার-সাইড সার্চ/ফিল্টার/সর্ট/পেজিনেশন + শেয়ারযোগ্য URL; ৮ বিভাগ, ৬৪ জেলা, ৪৯৫ উপজেলা।
- ⏳ **এখনো বাকি:** আসল পেমেন্ট গেটওয়ে (bKash/SSLCommerz — মার্চেন্ট/স্যান্ডবক্স অ্যাকাউন্ট লাগে), লিস্টিং গ্রিডের skeleton লোডার ও মোবাইল পলিশ।