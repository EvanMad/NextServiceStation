import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'location-viewer',
  description: 'Created by Evan Madurai with v0',
  generator: 'v0.dev',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
