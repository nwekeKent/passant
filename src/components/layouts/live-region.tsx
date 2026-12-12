import { useAnnouncerStore } from '@/store/announcer-store';

/** The app's single polite live region. Write to it with `announce()`. */
export function LiveRegion() {
  const { message, id } = useAnnouncerStore();
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="sr-only"
      data-testid="live-region"
    >
      <span key={id}>{message}</span>
    </div>
  );
}
