import { useId, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { GearIcon, ListIcon, XIcon } from '@phosphor-icons/react';

import { Button } from '@/components/ui/button';

import { BrandMark } from './brand-mark';
import { NAV_ITEMS, SETTINGS_ITEM } from './nav-items';
import { NavLink } from './nav-link';

/**
 * Tablet nav (640–899px): brand and a menu button that opens the tab list.
 * On phones the menu button is replaced by a settings link; the tabs sit at
 * the bottom instead.
 */
export function TopBar({ studyDue }: { studyDue?: number }) {
  const [open, setOpen] = useState(false);
  const menuId = useId();

  return (
    <div className="border-b border-line bg-surface">
      <div className="flex h-14 items-center gap-2 px-3">
        <p className="flex items-center gap-2.5 px-1 font-serif text-[18px] font-semibold">
          <BrandMark />
          Passant
        </p>
        <Link
          to={SETTINGS_ITEM.to}
          aria-label="Settings"
          className="ml-auto flex size-11 items-center justify-center rounded-md text-dim hover:bg-raised hover:text-foreground sm:hidden"
        >
          <GearIcon size={18} aria-hidden />
        </Link>
        <Button
          variant="ghost"
          size="icon-lg"
          className="ml-auto hidden sm:inline-flex"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <XIcon aria-hidden /> : <ListIcon aria-hidden />}
        </Button>
      </div>
      <nav
        id={menuId}
        aria-label="Main"
        hidden={!open}
        className="border-t border-line-soft px-3 py-2"
      >
        <ul className="flex flex-col gap-1">
          {[...NAV_ITEMS, SETTINGS_ITEM].map((item) => (
            <li key={item.to}>
              <NavLink
                item={item}
                variant="sidebar"
                badge={item.badge === 'study-due' ? studyDue : undefined}
                onNavigate={() => setOpen(false)}
              />
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
