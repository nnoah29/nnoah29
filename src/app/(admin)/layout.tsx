import type { Metadata, Viewport } from 'next';
import './admin.css';

export const metadata: Metadata = {
  title: 'Portfolio Admin — Noah TOFFA',
  description:
    "Console d'administration dynamique pour éditer, prévisualiser, versionner et exporter la configuration JSON de votre portfolio.",
  openGraph: {
    title: 'Portfolio Admin — Noah TOFFA',
    description:
      "Console d'administration dynamique pour éditer, prévisualiser, versionner et exporter la configuration JSON de votre portfolio.",
  },
  icons: {
    icon: '/assets/images/favicon.png',
  },
  robots: {
    index: false,
    follow: false,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function AdminRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
