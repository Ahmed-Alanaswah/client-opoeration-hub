import type { ReactNode } from 'react';
import { Header } from '../components/layout/Header';

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-screen-2xl px-4 py-6 sm:px-6">{children}</main>
    </>
  );
}
