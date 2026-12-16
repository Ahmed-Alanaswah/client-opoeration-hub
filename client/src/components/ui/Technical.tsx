import type { ReactNode } from 'react';

/** Protocol details and raw errors: always left to right, never translated. */
export function Technical({ children }: { children: ReactNode }) {
  return <bdi dir="ltr">{children}</bdi>;
}
