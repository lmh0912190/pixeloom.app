import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'DailyMosaic — Daily Digital Art from the Web',
  description: 'A pixel advertising platform where registered websites compose a daily-changing mosaic artwork. Art-first, discovery-second.',
  openGraph: {
    title: 'DailyMosaic',
    description: 'Daily digital art made from websites',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
