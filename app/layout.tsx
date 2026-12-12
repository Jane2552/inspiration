import { Analytics } from '@vercel/analytics/next'
import { Huninn, Zen_Maru_Gothic } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import './globals.css'

const zenMaruGothic = Zen_Maru_Gothic({
  weight: '400',
  subsets: ['latin', 'japanese'],
  display: 'swap',
  variable: '--font-zen-maru',
})

const huninn = Huninn({
  weight: '400',
  subsets: ['latin', 'chinese-traditional'],
  display: 'swap',
  variable: '--font-huninn',
})

export const metadata: Metadata = {
  title: '靈感盲盒｜收藏日常靈光',
  description: '收藏那些一閃而過的好點子，隨機組合，讓靈感重新相遇。',
  generator: 'v0.app',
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
  themeColor: '#f7f6f2',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-Hant" className={`${zenMaruGothic.variable} ${huninn.variable}`}>
      <body className={`${zenMaruGothic.className} font-sans antialiased`}>
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}