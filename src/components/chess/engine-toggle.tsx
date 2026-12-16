import { CpuIcon } from '@phosphor-icons/react';

import { Button } from '@/components/ui/button';

export function EngineToggle({
  on,
  onChange,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <Button aria-pressed={on} onClick={() => onChange(!on)}>
      <CpuIcon aria-hidden />
      {on ? 'Hide engine' : 'Show engine'}
    </Button>
  );
}
