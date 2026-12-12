import { Link, useMatchRoute } from '@tanstack/react-router';

import { cn } from '@/lib/utils';

import type { NavItem } from './nav-items';

type NavLinkProps = {
  item: NavItem;
  badge?: number;
  /** sidebar: icon + label row. rail: icon only. tab: icon over a small label. */
  variant: 'sidebar' | 'rail' | 'tab';
  onNavigate?: () => void;
};

function Badge({ count, variant }: { count: number; variant: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'rounded-sm bg-primary px-1.5 font-mono text-[10.5px] leading-[18px] font-semibold text-primary-foreground tabular-nums',
        variant === 'sidebar' ? 'ml-auto' : 'absolute top-1 right-1 px-1',
      )}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}

export function NavLink({ item, badge, variant, onNavigate }: NavLinkProps) {
  const matchRoute = useMatchRoute();
  const active = Boolean(matchRoute({ to: item.to, fuzzy: item.to !== '/' }));
  const Icon = item.icon;
  const showBadge = badge !== undefined && badge > 0;
  const label = showBadge ? `${item.label}, ${badge} due` : item.label;

  return (
    <Link
      to={item.to}
      activeOptions={{ exact: item.to === '/' }}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      aria-label={variant === 'sidebar' ? undefined : label}
      title={variant === 'rail' ? item.label : undefined}
      className={cn(
        'relative flex items-center rounded-[7px] text-dim transition-colors duration-120 ease-out hover:bg-raised hover:text-foreground',
        active && 'bg-selection font-semibold text-primary hover:bg-selection',
        variant === 'sidebar' && 'h-11 gap-3 px-3',
        variant === 'rail' && 'size-11 justify-center',
        variant === 'tab' &&
          'h-14 min-w-11 flex-1 flex-col justify-center gap-0.5 rounded-md text-[10.5px]',
      )}
    >
      <Icon size={18} weight={active ? 'fill' : 'regular'} aria-hidden />
      {variant === 'sidebar' && <span>{item.label}</span>}
      {variant === 'sidebar' && showBadge && (
        <span className="sr-only">, {badge} due</span>
      )}
      {variant === 'tab' && <span aria-hidden="true">{item.label}</span>}
      {showBadge && <Badge count={badge} variant={variant} />}
    </Link>
  );
}
