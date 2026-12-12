import { NAV_ITEMS } from './nav-items';
import { NavLink } from './nav-link';

/** Phone nav (under 640px): the five tabs along the bottom. */
export function BottomTabs({ studyDue }: { studyDue?: number }) {
  return (
    <nav
      aria-label="Main"
      className="border-t border-line bg-surface px-1.5 pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="flex">
        {NAV_ITEMS.map((item) => (
          <li key={item.to} className="flex flex-1">
            <NavLink
              item={item}
              variant="tab"
              badge={item.badge === 'study-due' ? studyDue : undefined}
            />
          </li>
        ))}
      </ul>
    </nav>
  );
}
