import { toast } from 'sonner';

import type { Book } from '@/lib/db';
import type { SectionText } from '@/lib/epub/text';
import { readSectionInWorker, type SavedReading } from '@/lib/parser';

import { useSaveReadExample } from '../api';
import { matchSaved, type FoundExample } from './use-section';

/** Keep an example found in the text, as it is or with the reader's answers. */
export function useCorrectExample(book: Book, page: number) {
  const save = useSaveReadExample();
  const onError = () => toast("That couldn't be saved on this device.");

  return {
    /** Save it as it was read, to open it. */
    keep(found: FoundExample, then: (exampleId: number) => void) {
      save.mutate(
        async () => ({
          bookId: book.id,
          page,
          textStart: found.start,
          title: found.title,
          tree: found.tree,
          source: found.saved?.start.source,
          fixes: found.saved?.fixes,
        }),
        { onSuccess: then, onError },
      );
    },
    /** Read it again with other answers, and save what comes of it. */
    correct(
      section: SectionText,
      found: FoundExample,
      answers: SavedReading,
      then: (exampleId: number, again: FoundExample) => void,
    ) {
      let again = found;
      save.mutate(
        async () => {
          const examples = await readSectionInWorker(
            section.text,
            section.headings,
            { [found.start]: answers },
          );
          const read = examples.find((e) => e.start === found.start);
          if (!read) throw new Error('That example is gone');
          again = matchSaved(read, found.saved);
          return {
            bookId: book.id,
            page,
            textStart: found.start,
            title: found.title,
            tree: again.tree,
            source: answers.source,
            fixes: answers.fixes ?? {},
          };
        },
        { onSuccess: (id) => then(id, again), onError },
      );
    },
  };
}

/** The answers already given about an example. */
export function answersFor({ saved }: FoundExample): SavedReading {
  if (!saved) return {};
  const { fen, source } = saved.start;
  return {
    ...(source !== 'initial' && {
      startFen: fen,
      source: source as SavedReading['source'],
    }),
    fixes: saved.fixes,
  };
}
