import { Brand } from './Brand';
import { Navigation } from './Navigation';
import { Preferences } from './Preferences';
import { SearchButton } from './SearchButton';

/** Navigation on wide screens. Narrow screens use `MobileNavigation`. */
export function Sidebar({ onSearch }: { onSearch: () => void }) {
  return (
    <div className="sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto bg-brand-900 px-4 py-5 lg:flex">
      <div className="px-1">
        <Brand />
      </div>
      <SearchButton onClick={onSearch} />
      <Navigation />
      <div className="mt-auto">
        <Preferences />
      </div>
    </div>
  );
}
