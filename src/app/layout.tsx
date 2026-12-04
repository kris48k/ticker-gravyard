import type { Metadata, Viewport } from 'next'
import { Mystery_Quest } from 'next/font/google'
import type { ReactNode } from 'react'
import '../index.css'

// Free, witchy display font (Open Font License). Used for titles only.
const witchFont = Mystery_Quest({
  weight: '400',
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-witch',
})

export const metadata: Metadata = {
  title: 'The Ticker Graveyard',
  description:
    'A moonlit cemetery of famous dead assets. Read how they died, light a candle, and bury your own trade.',
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/icons/icon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/icons/icon-180.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#050510',
  colorScheme: 'dark',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={witchFont.variable}>
      <body>
        <div id="root">{children}</div>
      </body>
    </html>
  )
}
