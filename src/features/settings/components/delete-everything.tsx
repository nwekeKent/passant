import { useEffect, useRef, useState } from 'react';
import { TrashIcon } from '@phosphor-icons/react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { stopGameImport } from '@/store/game-import-store';
import { stopGameReview } from '@/store/game-review-store';

import { useDeleteEverything } from '../api';

/** Asks twice, and suggests an export first (X4). */
export function DeleteEverything() {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const question = useRef<HTMLParagraphElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const deleteAll = useDeleteEverything();

  // The button just pressed is gone, so focus moves on to what replaced it.
  useEffect(() => {
    if (step) question.current?.focus();
  }, [step]);

  function close() {
    setStep(0);
    requestAnimationFrame(() => start.current?.focus());
  }

  if (step === 0) {
    return (
      <Button
        ref={start}
        variant="danger"
        className="self-start"
        onClick={() => setStep(1)}
      >
        <TrashIcon aria-hidden />
        Delete everything
      </Button>
    );
  }
  return (
    <div
      role="group"
      aria-label="Delete everything"
      className="rounded-md border border-error/30 bg-error/10 p-3"
    >
      <p ref={question} tabIndex={-1} className="outline-none">
        {step === 1
          ? 'This deletes every book, game, note, study card and setting on this device. Export your data first if you might want it back.'
          : "Delete everything now? This can't be undone."}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {step === 1 ? (
          <Button variant="danger" size="sm" onClick={() => setStep(2)}>
            Continue
          </Button>
        ) : (
          <Button
            variant="danger"
            size="sm"
            disabled={deleteAll.isPending}
            onClick={() => {
              stopGameImport();
              stopGameReview();
              deleteAll.mutate(undefined, {
                onSuccess: () => {
                  toast('Everything was deleted.');
                  close();
                },
                onError: () => toast("That couldn't be deleted. Try again."),
              });
            }}
          >
            Yes, delete everything
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={close}>
          Keep my data
        </Button>
      </div>
    </div>
  );
}
