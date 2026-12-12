export type IsolationStatus = { isolated: boolean; message: string };

/**
 * Multi-threaded Stockfish needs SharedArrayBuffer, which browsers only allow
 * on cross-origin-isolated pages. Without the COOP/COEP headers the engine
 * falls back to one thread instead of breaking.
 */
export function getIsolationStatus(
  scope: { crossOriginIsolated?: boolean } = globalThis,
): IsolationStatus {
  const isolated = scope.crossOriginIsolated === true;
  return {
    isolated,
    message: isolated
      ? 'Passant: cross-origin isolated, multi-threaded engine available.'
      : 'Passant: not cross-origin isolated. Check the COOP/COEP headers; the engine will run on one thread.',
  };
}

export function logIsolationStatus(
  scope?: { crossOriginIsolated?: boolean },
  logger: Pick<Console, 'info' | 'warn'> = console,
): boolean {
  const { isolated, message } = getIsolationStatus(scope);
  if (isolated) logger.info(message);
  else logger.warn(message);
  return isolated;
}
