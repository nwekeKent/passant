import { cva } from 'class-variance-authority';
import type { VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-body whitespace-nowrap transition-colors duration-120 ease-out disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
  {
    variants: {
      variant: {
        primary:
          'bg-primary font-semibold text-primary-foreground hover:bg-accent-hover',
        secondary:
          'border border-line-strong bg-raised font-medium text-foreground hover:bg-selection',
        ghost: 'font-medium text-dim hover:bg-raised hover:text-foreground',
        link: 'h-auto px-0 font-semibold text-primary hover:text-accent-hover hover:underline',
        danger:
          'border border-error/30 bg-raised font-medium text-error hover:bg-error/10',
      },
      size: {
        sm: 'h-8 px-3 pointer-coarse:h-11',
        md: 'h-9 px-4 pointer-coarse:h-11',
        lg: 'h-11 px-5',
        icon: 'size-9 pointer-coarse:size-11',
        'icon-lg': 'size-11',
      },
    },
    compoundVariants: [
      {
        variant: 'link',
        className: 'h-auto px-0 pointer-coarse:h-auto pointer-coarse:min-h-11',
      },
    ],
    defaultVariants: {
      variant: 'secondary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends React.ComponentProps<'button'>, VariantProps<typeof buttonVariants> {}

function Button({
  className,
  variant,
  size,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
