import { BrandMark } from './brand-mark';
import { NAV_ITEMS, SETTINGS_ITEM } from './nav-items';
import { NavLink } from './nav-link';

export function NavSidebar({ studyDue }: { studyDue?: number }) {
  return (
    <nav
      aria-label="Main"
      className="flex h-full w-[212px] flex-col border-r border-line bg-surface px-3.5 py-[22px]"
    >
      <p className="mb-6 flex items-center gap-2.5 px-3 font-serif text-[19px] font-semibold">
        <BrandMark />
        Passant
      </p>
      <ul className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => (
          <li key={item.to}>
            <NavLink
              item={item}
              variant="sidebar"
              badge={item.badge === 'study-due' ? studyDue : undefined}
            />
          </li>
        ))}
      </ul>
      <div className="mt-auto">
        <NavLink item={SETTINGS_ITEM} variant="sidebar" />
      </div>
    </nav>
  );
}
