import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Media — Video on Demand',
  description: 'Upload, transcode to HLS, and stream videos on demand.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">{children}</body>
    </html>
  );
}
