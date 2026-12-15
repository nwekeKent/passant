import { render, renderHook } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { useBoardKeys } from './use-board-keys';

const handlers = () => ({
  onPrevious: vi.fn(),
  onNext: vi.fn(),
  onEnterVariation: vi.fn(),
  onLeaveVariation: vi.fn(),
  onStart: vi.fn(),
  onEnd: vi.fn(),
});

describe('useBoardKeys', () => {
  it('maps each key to its move', async () => {
    const h = handlers();
    renderHook(() => useBoardKeys(h));
    await userEvent.keyboard(
      '{ArrowLeft}{ArrowRight}{ArrowDown}{ArrowUp}{Home}{End}',
    );
    for (const handler of Object.values(h)) {
      expect(handler).toHaveBeenCalledTimes(1);
    }
  });

  it('leaves text fields and shortcuts alone', async () => {
    const h = handlers();
    renderHook(() => useBoardKeys(h));
    const { getByRole } = render(<input aria-label="Move" />);
    await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}');
    await userEvent.click(getByRole('textbox'));
    await userEvent.keyboard('{ArrowLeft}{Home}');
    expect(h.onPrevious).not.toHaveBeenCalled();
    expect(h.onStart).not.toHaveBeenCalled();
  });
});
