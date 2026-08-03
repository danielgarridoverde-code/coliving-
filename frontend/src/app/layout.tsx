import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

// Única fuente de verdad tipográfica para TODA la app (residente, aplicante,
// admin). Self-hosted por next/font → sin request externo, idéntica en cualquier
// dispositivo o navegador (incluido abrir desde Google). Inter ≈ San Francisco
// de Apple → look de app nativa. Expone la variable CSS --font-inter.
const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-inter',
});

// Viewport de app: escala inicial 1, ancho del dispositivo, sin desbordes.
// Se mantiene el zoom accesible (userScalable no se bloquea).
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FBFBFD',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://lolocoliving.com'),
  title: {
    default: 'LoLô Co-Living — Tu lugar. Tu gente. Tu hogar.',
    template: '%s | LoLô Co-Living',
  },
  description: 'Habitaciones privadas amuebladas en Smyrna, TN. Servicios incluidos, contratos flexibles y aplicación online para una mudanza simple y rápida.',
  keywords: ['coliving', 'co-living', 'habitaciones amuebladas', 'Smyrna TN', 'Tennessee', 'LoLô', 'furnished rooms'],
  authors: [{ name: 'LoLô Co-Living', url: 'https://lolocoliving.com' }],
  alternates: {
    canonical: 'https://lolocoliving.com',
  },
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

// Datos estructurados (schema.org) — ayudan a Google a entender que es un
// negocio de co-living real en Smyrna, TN y a mostrarlo mejor en resultados.
const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'LodgingBusiness',
  name: 'LoLô Co-Living',
  url: 'https://lolocoliving.com',
  logo: 'https://lolocoliving.com/images/lolo_logo_transparente.png',
  image: 'https://lolocoliving.com/images/lolo_logo_transparente.png',
  description: 'Habitaciones privadas amuebladas en Smyrna, TN. Servicios incluidos, contratos flexibles y aplicación online.',
  email: 'info@lolocoliving.com',
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Smyrna',
    addressRegion: 'TN',
    addressCountry: 'US',
  },
  areaServed: 'Smyrna, Tennessee',
  priceRange: '$$',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={inter.variable}>
      <body className="antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
