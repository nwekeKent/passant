import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { XIcon } from '@phosphor-icons/react';

import { Button } from './button';

type SheetProps = {
  open: boolean;
  /** Escape, the close button or a press outside. */
  onClose: () => void;
  title: string;
  children: ReactNode;
};

/** A panel over the right side of the screen; the whole screen on a phone. */
export function Sheet({ open, onClose, title, children }: SheetProps) {
  // A field inside can take the focus before the dialog notes where it was.
  const opener = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (open && document.activeElement instanceof HTMLElement) {
      opener.current = document.activeElement;
    }
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/30 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          finalFocus={opener}
          className="fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-line bg-background text-foreground shadow-pop transition-transform duration-200 ease-out outline-none data-ending-style:translate-x-full data-starting-style:translate-x-full sm:max-w-[440px]"
        >
          <div className="flex items-center border-b border-line py-3 pr-3 pl-5">
            <Dialog.Title className="flex-1 text-title font-semibold">
              {title}
            </Dialog.Title>
            <Dialog.Close
              render={<Button size="icon" variant="ghost" aria-label="Close" />}
            >
              <XIcon aria-hidden />
            </Dialog.Close>
          </div>
          <div className="relative min-h-0 flex-1 overflow-y-auto p-5">
            {children}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
