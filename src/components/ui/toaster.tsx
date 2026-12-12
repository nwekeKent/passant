import { Toaster as Sonner } from 'sonner';

/** Bottom-right toasts, 2.5 s, announced politely (DESIGN_SYSTEM.md §6). */
export function Toaster() {
  return (
    <Sonner
      position="bottom-right"
      duration={2500}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex w-[356px] items-start gap-2.5 rounded-lg border border-line bg-card px-4 py-3 text-body text-foreground shadow-pop',
          title: 'font-medium',
          description: 'text-meta text-muted-foreground',
          actionButton:
            'ml-auto rounded-sm px-2 py-1 font-semibold text-primary hover:bg-raised',
        },
      }}
    />
  );
}
