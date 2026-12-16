import { createContext, useContext } from 'react';
import type { ErrorCode } from '../../api/errors';
import type { en } from '../../i18n/en';

/** Holds keys rather than text, so a visible notice follows a language change. */
export interface Notice {
  tone: 'success' | 'warning' | 'error';
  message: keyof typeof en.notice;
  ref?: string;
  name?: string;
  error?: ErrorCode;
  /** Raw technical reason, shown untranslated. */
  detail?: string | null;
}

export const NoticeContext = createContext<(notice: Notice) => void>(() => {});
export const useNotify = () => useContext(NoticeContext);
