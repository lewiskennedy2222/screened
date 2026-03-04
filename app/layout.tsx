import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: 'SCREENED — Log the cinema. Own the seat.',
  description:
    'The app for people who still believe in going to the cinema. Log your screenings, find your seat, earn your place. London only. For now.',
  openGraph: {
    title: 'SCREENED',
    description: 'Log the cinema. Own the seat.',
    type: 'website',
    locale: 'en_GB',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SCREENED — Log the cinema. Own the seat.',
    description: 'The app for people who still believe in going to the cinema.',
  },
  keywords: [
    'cinema',
    'film',
    'london cinema',
    'movie log',
    'BFI',
    'Curzon',
    'Everyman',
    'cinema app',
    'film tracking',
  ],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="grain scanlines bg-cinema-black text-cinema-cream antialiased">
        {children}
      </body>
    </html>
  )
}
