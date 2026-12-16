import type { Metadata, Viewport } from 'next';
import '../globals.css';
import { PreloaderAndScripts } from '@/components/PreloaderAndScripts';

export const metadata: Metadata = {
  title: 'Noah TOFFA',
  verification: {
    google: 'puruykcCZ_EdidLJFNBVFoGwyxmnnGwjca1VFFnemIw',
  },
  openGraph: {
    title: 'Noah TOFFA – Software Engineer',
    description: 'Construire des systèmes simples, solides et efficaces.',
    url: 'https://www.toffanoah.com',
    type: 'website',
    images: [
      {
        url: 'https://www.toffanoah.com/assets/og/preview.jpg',
        width: 1200,
        height: 630,
        type: 'image/jpeg',
      },
    ],
  },
  icons: {
    icon: '/assets/images/favicon.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
      </head>
      <body>
        <PreloaderAndScripts />
        {children}
      </body>
    </html>
  );
}
