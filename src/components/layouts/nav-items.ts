import {
  ArrowCounterClockwiseIcon,
  BookOpenIcon,
  GearIcon,
  HouseIcon,
  SquaresFourIcon,
  TagIcon,
  type Icon,
} from '@phosphor-icons/react';

export type NavTo =
  | '/'
  | '/study'
  | '/analysis'
  | '/books'
  | '/notes'
  | '/settings';

export type NavItem = {
  to: NavTo;
  label: string;
  icon: Icon;
  /** Shows the Study due-count badge. */
  badge?: 'study-due';
};

/** The five tabs, in order. Icons have fixed meanings (DESIGN_SYSTEM.md §7). */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'Home', icon: HouseIcon },
  {
    to: '/study',
    label: 'Study',
    icon: ArrowCounterClockwiseIcon,
    badge: 'study-due',
  },
  { to: '/analysis', label: 'Analysis', icon: SquaresFourIcon },
  { to: '/books', label: 'Books', icon: BookOpenIcon },
  { to: '/notes', label: 'Notes', icon: TagIcon },
];

export const SETTINGS_ITEM: NavItem = {
  to: '/settings',
  label: 'Settings',
  icon: GearIcon,
};
