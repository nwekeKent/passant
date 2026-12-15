import type { ReactNode } from 'react';
import {
  ArrowsDownUpIcon,
  CaretDoubleLeftIcon,
  CaretDoubleRightIcon,
  CaretLeftIcon,
  CaretRightIcon,
} from '@phosphor-icons/react';

import { Button } from '@/components/ui/button';

type BoardControlsProps = {
  onStart: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onEnd: () => void;
  onFlip: () => void;
  atStart: boolean;
  atEnd: boolean;
};

export function BoardControls(props: BoardControlsProps) {
  const { atStart, atEnd } = props;
  return (
    <div className="flex items-center gap-1.5">
      <Control label="Start" onClick={props.onStart} disabled={atStart}>
        <CaretDoubleLeftIcon aria-hidden />
      </Control>
      <Control
        label="Previous move"
        onClick={props.onPrevious}
        disabled={atStart}
      >
        <CaretLeftIcon aria-hidden />
      </Control>
      <Control label="Next move" onClick={props.onNext} disabled={atEnd}>
        <CaretRightIcon aria-hidden />
      </Control>
      <Control label="End" onClick={props.onEnd}>
        <CaretDoubleRightIcon aria-hidden />
      </Control>
      <Control label="Flip board" onClick={props.onFlip}>
        <ArrowsDownUpIcon aria-hidden />
      </Control>
    </div>
  );
}

function Control({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  // aria-disabled keeps keyboard focus when you step onto the last move.
  return (
    <Button
      size="icon-lg"
      aria-label={label}
      title={label}
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onClick}
      className="aria-disabled:opacity-50"
    >
      {children}
    </Button>
  );
}
