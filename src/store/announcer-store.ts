import { create } from 'zustand';

type AnnouncerState = {
  message: string;
  /** Bumped on every call so repeating the same text is still announced. */
  id: number;
};

export const useAnnouncerStore = create<AnnouncerState>()(() => ({
  message: '',
  id: 0,
}));

/** Read a short message to screen readers via the app's polite live region. */
export function announce(message: string) {
  useAnnouncerStore.setState((s) => ({ message, id: s.id + 1 }));
}
