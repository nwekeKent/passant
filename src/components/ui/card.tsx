import type { HTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/utils';

type CardProps = HTMLAttributes<HTMLElement> & {
  /** dashed: optional features such as "Connect your games". */
  variant?: 'default' | 'dashed';
  as?: 'section' | 'div' | 'article';
};

export function Card({
  variant = 'default',
  as: Tag = 'section',
  className,
  ...props
}: CardProps) {
  return (
    <Tag
      className={cn(
        'rounded-lg border',
        variant === 'default' && 'border-line bg-card',
        variant === 'dashed' && 'border-dashed border-dash',
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  title,
  meta,
  className,
}: {
  title: ReactNode;
  meta?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 border-b border-line-soft px-4 py-3',
        className,
      )}
    >
      <h2 className="font-semibold">{title}</h2>
      {meta && (
        <div className="ml-auto text-meta text-muted-foreground">{meta}</div>
      )}
    </div>
  );
}

export function CardBody({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-4', className)} {...props} />;
}
