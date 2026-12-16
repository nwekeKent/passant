import { useEffect } from 'react';
import { toast } from 'sonner';
import { useRegisterSW } from 'virtual:pwa-register/react';

const HOUR = 3_600_000;

/**
 * Keeps a copy of the app for use offline, and says when a new version is
 * ready. It never reloads by itself: that would interrupt a session (X5).
 */
export function UpdatePrompt() {
  const {
    needRefresh: [ready],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      setInterval(() => {
        if (navigator.onLine) registration.update().catch(() => {});
      }, HOUR);
    },
  });

  useEffect(() => {
    if (!ready) return;
    toast('A new version is ready', {
      id: 'update',
      duration: Infinity,
      action: { label: 'Reload', onClick: () => void updateServiceWorker() },
    });
  }, [ready, updateServiceWorker]);

  return null;
}
