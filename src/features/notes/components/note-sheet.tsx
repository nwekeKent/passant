import { useId, useState } from 'react';
import { toast } from 'sonner';

import { MiniBoard, type BoardShape } from '@/components/chess';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Sheet } from '@/components/ui/sheet';
import { cleanTags, type Note, type SourceRef } from '@/lib/db';

import { useDeleteNote, useSaveNote, useTagNames } from '../api';
import { describeShapes, mergeShapes } from '../lib/shapes';
import { TagField } from './tag-field';

type NoteSheetProps = {
  open: boolean;
  onClose: () => void;
  /** Arrows on the board now. They're added to the note's. */
  drawn?: BoardShape[];
  onSaved?: () => void;
} & (
  | { note: Note }
  | {
      note?: undefined;
      fen: string;
      /** Suggested title, e.g. "After 12…Qe7". */
      title: string;
      source: SourceRef;
    }
);

/** Write a note on a position, or change one. */
export function NoteSheet(props: NoteSheetProps) {
  const [dirty, setDirty] = useState(false);
  const [leaving, setLeaving] = useState(false);

  function close() {
    setDirty(false);
    setLeaving(false);
    props.onClose();
  }

  return (
    <Sheet
      open={props.open}
      onClose={() => (dirty ? setLeaving(true) : close())}
      title={props.note ? 'Edit note' : 'Save position'}
    >
      <NoteForm
        {...props}
        onDirty={() => setDirty(true)}
        onDone={close}
        leaving={leaving}
        onStay={() => setLeaving(false)}
      />
    </Sheet>
  );
}

function NoteForm({
  drawn = [],
  onSaved,
  onDirty,
  onDone,
  leaving,
  onStay,
  ...props
}: NoteSheetProps & {
  onDirty: () => void;
  onDone: () => void;
  leaving: boolean;
  onStay: () => void;
}) {
  const { note } = props;
  const id = useId();
  const known = useTagNames();
  const save = useSaveNote();
  const remove = useDeleteNote();
  const [title, setTitle] = useState(note ? (note.title ?? '') : props.title);
  const [body, setBody] = useState(note?.body ?? '');
  const [tags, setTags] = useState(note?.tags ?? []);
  const [tagDraft, setTagDraft] = useState('');
  const [shapes, setShapes] = useState(() =>
    mergeShapes(note?.shapes ?? [], drawn),
  );
  const [deleting, setDeleting] = useState(false);
  const fen = note ? note.fen : props.fen;

  function submit() {
    save.mutate(
      {
        target: note ? { id: note.id } : { fen, source: props.source },
        content: {
          title,
          body,
          tags: cleanTags([...tags, ...tagDraft.split(',')], known),
          shapes,
        },
      },
      {
        onSuccess: () => {
          toast(note ? 'Note saved.' : 'Position saved to your notes.');
          onSaved?.();
          onDone();
        },
      },
    );
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="flex items-start gap-4">
        <MiniBoard
          fen={fen}
          shapes={shapes}
          label="Position in this note"
          className="w-36 shrink-0"
        />
        <div className="min-w-0 text-dim">
          {shapes.length > 0 ? (
            <>
              <p>Marked: {describeShapes(shapes)}</p>
              <Button
                size="sm"
                className="mt-2"
                onClick={() => {
                  setShapes([]);
                  onDirty();
                }}
              >
                Remove marks
              </Button>
            </>
          ) : (
            <p className="pointer-coarse:hidden">
              To add arrows, close this and drag on the board with the right
              mouse button.
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-title`} className="font-semibold">
          Title
        </label>
        <Input
          id={`${id}-title`}
          value={title}
          autoComplete="off"
          onChange={(event) => {
            setTitle(event.target.value);
            onDirty();
          }}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-body`} className="font-semibold">
          Note
        </label>
        <Textarea
          id={`${id}-body`}
          autoFocus
          rows={7}
          value={body}
          aria-describedby={`${id}-help`}
          onChange={(event) => {
            setBody(event.target.value);
            onDirty();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              submit();
            }
          }}
        />
        <p id={`${id}-help`} className="text-meta text-muted-foreground">
          **Bold**, *italic* and lists starting with a dash work here.
        </p>
      </div>

      <TagField
        tags={tags}
        known={known}
        draft={tagDraft}
        onChange={(next) => {
          setTags(next);
          onDirty();
        }}
        onDraft={(next) => {
          setTagDraft(next);
          if (next) onDirty();
        }}
      />

      {save.isError && (
        <p role="alert" className="text-error">
          ✗ The note couldn't be saved on this device. Try again.
        </p>
      )}

      {leaving ? (
        <Confirm
          question="Close without saving?"
          yes="Discard changes"
          no="Keep writing"
          onYes={onDone}
          onNo={onStay}
        />
      ) : deleting ? (
        <Confirm
          question="Delete this note? This can't be undone."
          yes="Delete note"
          no="Keep it"
          disabled={remove.isPending}
          onYes={() =>
            remove.mutate(note!.id, {
              onSuccess: () => {
                toast('Note deleted.');
                onDone();
              },
              onError: () => toast("The note couldn't be deleted."),
            })
          }
          onNo={() => setDeleting(false)}
        />
      ) : (
        <div className="flex items-center gap-2">
          <Button type="submit" variant="primary" disabled={save.isPending}>
            {note ? 'Save note' : 'Save position'}
          </Button>
          {note && (
            <Button
              variant="danger"
              className="ml-auto"
              onClick={() => setDeleting(true)}
            >
              Delete note
            </Button>
          )}
        </div>
      )}
    </form>
  );
}

function Confirm({
  question,
  yes,
  no,
  onYes,
  onNo,
  disabled,
}: {
  question: string;
  yes: string;
  no: string;
  onYes: () => void;
  onNo: () => void;
  disabled?: boolean;
}) {
  return (
    <div role="alert" className="rounded-md border border-error/30 p-3">
      <p className="mb-3 font-semibold">{question}</p>
      <div className="flex gap-2">
        <Button autoFocus onClick={onNo}>
          {no}
        </Button>
        <Button variant="danger" disabled={disabled} onClick={onYes}>
          {yes}
        </Button>
      </div>
    </div>
  );
}
