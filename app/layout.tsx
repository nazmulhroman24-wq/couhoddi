import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Inter, IBM_Plex_Mono, Noto_Sans_Bengali } from 'next/font/google'
import { LanguageProvider } from '@/lib/i18n'
import { AuthProvider } from '@/lib/use-auth'
import { AppShell } from '@/components/app-shell'
import { SITE_URL } from '@/lib/site'
import './globals.css'

const _inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const _notoSansBengali = Noto_Sans_Bengali({
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-bengali',
  display: 'swap',
})
const _plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-plex-mono' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'চৌহদ্দি — যাচাইকৃত জমির লিস্টিং, বাংলাদেশ',
    template: '%s | চৌহদ্দি',
  },
  description:
    'জেলা, উপজেলা ও মৌজা অনুযায়ী যাচাইকৃত জমি খুঁজুন। খতিয়ান, দাগ, দলিল ও ওয়ারিশান সনদসহ মালিকের সাথে সরাসরি যোগাযোগ করুন।',
  applicationName: 'চৌহদ্দি (Couhoddi)',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'bn_BD',
    alternateLocale: ['en_US'],
    siteName: 'চৌহদ্দি (Couhoddi)',
    title: 'চৌহদ্দি — যাচাইকৃত জমির লিস্টিং, বাংলাদেশ',
    description:
      'জেলা, উপজেলা ও মৌজা অনুযায়ী যাচাইকৃত জমি খুঁজুন। খতিয়ান, দাগ, দলিল ও ওয়ারিশান সনদসহ মালিকের সাথে সরাসরি যোগাযোগ করুন।',
    url: SITE_URL,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'চৌহদ্দি — যাচাইকৃত জমির লিস্টিং, বাংলাদেশ',
    description:
      'জেলা, উপজেলা ও মৌজা অনুযায়ী যাচাইকৃত জমি খুঁজুন। খতিয়ান, দাগ, দলিল ও ওয়ারিশান সনদসহ মালিকের সাথে সরাসরি যোগাযোগ করুন।',
  },
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#0f8a65',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="bn" className={`bg-background ${_notoSansBengali.variable} ${_inter.variable} ${_plexMono.variable}`}>
      <body suppressHydrationWarning className="font-sans antialiased">
        <LanguageProvider>
          <AuthProvider>
            <AppShell>{children}</AppShell>
          </AuthProvider>
        </LanguageProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
