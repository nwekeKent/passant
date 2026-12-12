import { BrandMark } from './brand-mark';
import { NAV_ITEMS, SETTINGS_ITEM } from './nav-items';
import { NavLink } from './nav-link';

/** Focus-mode nav (reader, paste): icons only, 64px wide. */
export function NavRail({ studyDue }: { studyDue?: number }) {
  return (
    <nav
      aria-label="Main"
      className="flex h-full w-16 flex-col items-center border-r border-line bg-surface py-[22px]"
    >
      <p className="mb-6 flex size-11 items-center justify-center">
        <BrandMark />
        <span className="sr-only">Passant</span>
      </p>
      <ul className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => (
          <li key={item.to}>
            <NavLink
              item={item}
              variant="rail"
              badge={item.badge === 'study-due' ? studyDue : undefined}
            />
          </li>
        ))}
      </ul>
      <div className="mt-auto">
        <NavLink item={SETTINGS_ITEM} variant="rail" />
      </div>
    </nav>
  );
}
