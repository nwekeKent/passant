import { getIsolationStatus, logIsolationStatus } from './isolation';

describe('isolation check', () => {
  it('reports isolated pages', () => {
    expect(getIsolationStatus({ crossOriginIsolated: true }).isolated).toBe(
      true,
    );
  });

  it('treats a missing flag as not isolated', () => {
    expect(getIsolationStatus({}).isolated).toBe(false);
  });

  it('warns when the headers are missing', () => {
    const logger = { info: vi.fn(), warn: vi.fn() };
    expect(logIsolationStatus({ crossOriginIsolated: false }, logger)).toBe(
      false,
    );
    expect(logger.warn).toHaveBeenCalledOnce();
    expect(logger.info).not.toHaveBeenCalled();
  });
});
