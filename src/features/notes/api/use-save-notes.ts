import { useMutation } from '@tanstack/react-query';

import {
  deleteNote,
  renameTag,
  saveNote,
  updateNote,
  type NoteContent,
  type SourceRef,
} from '@/lib/db';

// Notes stay on this device, so they must not wait for a connection.
const networkMode = 'always';

export type NoteTarget = { id: number } | { fen: string; source: SourceRef };

export function useSaveNote() {
  return useMutation({
    networkMode,
    mutationFn: async ({
      target,
      content,
    }: {
      target: NoteTarget;
      content: NoteContent;
    }) => {
      if ('id' in target) await updateNote(target.id, content);
      else await saveNote(target.fen, content, target.source);
    },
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
