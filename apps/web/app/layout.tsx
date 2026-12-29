import type { ReactNode } from 'react';
import './globals.css';
export const metadata = { title: 'IQA CBT', description: 'IQA Hybrid Computer Based Testing' };
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
