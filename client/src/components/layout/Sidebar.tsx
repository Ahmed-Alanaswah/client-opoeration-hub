import { Brand } from './Brand';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Navigation } from './Navigation';

/** Navigation on wide screens. Narrow screens use `MobileNavigation`. */
export function Sidebar() {
  return (
    <div className="sticky top-0 hidden h-dvh flex-col gap-8 overflow-y-auto bg-brand-900 px-4 py-5 lg:flex">
      <div className="px-1">
        <Brand />
      </div>
      <Navigation />
      <div className="mt-auto">
        <LanguageSwitcher />
      </div>
    </div>
  );
}
