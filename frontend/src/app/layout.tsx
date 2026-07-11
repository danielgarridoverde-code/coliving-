import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  metadataBase: new URL('https://lolocoliving.com'),
  title: {
    default: 'LoLô Co-Living — Tu lugar. Tu gente. Tu hogar.',
    template: '%s | LoLô Co-Living',
  },
  description: 'Habitaciones privadas amuebladas en Smyrna, TN. Servicios incluidos, contratos flexibles y aplicación online para una mudanza simple y rápida.',
  keywords: ['coliving', 'co-living', 'habitaciones amuebladas', 'Smyrna TN', 'Tennessee', 'LoLô', 'furnished rooms'],
  authors: [{ name: 'LoLô Co-Living', url: 'https://lolocoliving.com' }],
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  openGraph: {
    type: 'website',
    locale: 'es_MX',
    url: 'https://lolocoliving.com',
    siteName: 'LoLô Co-Living',
    title: 'LoLô Co-Living — Tu lugar. Tu gente. Tu hogar.',
    description: 'Habitaciones privadas amuebladas en Smyrna, TN. Servicios incluidos, contratos flexibles y aplicación online para una mudanza simple y rápida.',
    images: [
      {
        url: '/images/lolo_logo_transparente.png',
        width: 512,
        height: 512,
        alt: 'LoLô Co-Living',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'LoLô Co-Living — Tu lugar. Tu gente. Tu hogar.',
    description: 'Habitaciones privadas amuebladas en Smyrna, TN. Servicios incluidos, contratos flexibles y aplicación online.',
    images: ['/images/lolo_logo_transparente.png'],
  },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: '/images/lolo_logo_transparente.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
