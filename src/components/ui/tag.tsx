import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

type TagProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: 'default' | 'highlight' | 'mistake';
};

export function Tag({ tone = 'default', className, ...props }: TagProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-sm px-[7px] py-[3px] text-[11px] leading-none font-medium',
        tone === 'default' && 'bg-line-soft text-dim',
        tone === 'highlight' && 'bg-selection text-primary',
        tone === 'mistake' && 'border border-error/30 bg-error/10 text-error',
        className,
      )}
      {...props}
    />
  );
}
