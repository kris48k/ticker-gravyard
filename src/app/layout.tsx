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
  icons: { icon: '/favicon.svg' },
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
