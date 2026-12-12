import { act, renderHook } from '@testing-library/react';

import { useCounter } from './use-counter';

describe('useCounter', () => {
  it('increments and resets', () => {
    const { result } = renderHook(() => useCounter(2));

    act(() => result.current.increment());
    expect(result.current.count).toBe(3);

    act(() => result.current.reset());
    expect(result.current.count).toBe(2);
  });
});
