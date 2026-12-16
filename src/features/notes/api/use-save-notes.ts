import { useMutation } from '@tanstack/react-query';

import {
  addNoteCard,
  db,
  deleteNote,
  deleteNoteCard,
  renameTag,
  saveNote,
  updateNote,
  type NoteContent,
  type SourceRef,
} from '@/lib/db';

// Notes stay on this device, so they must not wait for a connection.
const networkMode = 'always';

/** A practice card asking for `answer`, or to recall the note. */
export type Practice = { answer?: string } | null;

export type NoteTarget =
  | { id: number; fen: string }
  | { fen: string; source: SourceRef };

export function useSaveNote() {
  return useMutation({
    networkMode,
    mutationFn: async ({
      target,
      content,
      practice,
    }: {
      target: NoteTarget;
      content: NoteContent;
      practice: Practice;
    }) =>
      db.transaction('rw', [db.notes, db.cards, db.reviews], async () => {
        let id: number;
        if ('id' in target) {
          id = target.id;
          await updateNote(id, content);
        } else id = await saveNote(target.fen, content, target.source);
        const { fen } = target;
        if (practice) await addNoteCard({ id, fen }, practice.answer);
        else await deleteNoteCard(id);
      }),
  });
}

export function useDeleteNote() {
  return useMutation({
    networkMode,
    mutationFn: (id: number) => deleteNote(id),
  });
}

export function useRenameTag() {
  return useMutation({
    networkMode,
    mutationFn: ({ from, to }: { from: string; to: string }) =>
      renameTag(from, to),
  });
}
