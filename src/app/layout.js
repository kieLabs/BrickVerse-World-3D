import { Fredoka, Nunito } from 'next/font/google';
import './globals.css';

const fredoka = Fredoka({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-fredoka',
  display: 'swap',
});

const nunito = Nunito({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-nunito',
  display: 'swap',
});

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#0f172a',
};

export const metadata = {
  title: 'BrickVerse World 3D — Free 3D Obby, Sandbox Builder & Lava Arena | Gamerkie Present',
  description:
    'Play BrickVerse World 3D directly in your browser. Explore a 3D Spawn Hub, conquer 25 Mega Obby Tower stages, build custom worlds in Sandbox Studio, survive Floor Is Lava, and unlock your Coin Tycoon base.',
  keywords: [
    'BrickVerse World 3D',
    '3D Obby browser game',
    '3D block builder sandbox',
    'Floor is Lava 3D game',
    'Coin Tycoon web game',
    'free 3D HTML5 game',
    'Gamerkie Present',
  ],
  authors: [{ name: 'Gamerkie Present' }],
  creator: 'Gamerkie Present',
  publisher: 'Gamerkie Present',
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: 'BrickVerse World 3D — Multi-World 3D Browser Game',
    description:
      'Jump, build, survive lava, and customize your 3D blocky avatar across 4 worlds with zero downloads. Presented by Gamerkie Present.',
    type: 'website',
    siteName: 'BrickVerse World 3D',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BrickVerse World 3D — Free 3D Obby & Sandbox Game',
    description:
      'Play 25 Obby stages, Sandbox Builder, Lava Survival, and Coin Tycoon right in your browser.',
  },
};

export default function RootLayout({ children }) {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: 'BrickVerse World 3D',
    description:
      'A free browser-based 3D multi-world game featuring a Central Hub Plaza, 25-Stage Mega Obby Tower, Block Builder Sandbox, Floor Is Lava Arena, and Mini Coin Tycoon.',
    genre: ['Platformer', 'Sandbox', 'Action', 'Adventure'],
    playMode: 'SinglePlayer',
    applicationCategory: 'Game',
    operatingSystem: 'Web Browser (Desktop & Mobile)',
    author: {
      '@type': 'Organization',
      name: 'Gamerkie Present',
      email: 'support@gamerkie.com',
    },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
    },
  };

  return (
    <html lang="en" className={`${fredoka.variable} ${nunito.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </head>
      <body className="bg-slate-950 text-white font-sans antialiased overflow-hidden select-none">
        {children}
      </body>
    </html>
  );
}
