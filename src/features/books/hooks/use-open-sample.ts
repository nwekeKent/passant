import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';

import { useAddSample } from '../api';

/** Open the sample chapter, adding it to the shelf first if it isn't there. */
export function useOpenSample() {
  const navigate = useNavigate();
  const { mutate, isPending } = useAddSample();
  return {
    isPending,
    openSample: () =>
      mutate(undefined, {
        onSuccess: (bookId) =>
          void navigate({
            to: '/books/$bookId/read',
            params: { bookId: String(bookId) },
          }),
        onError: () => toast("The sample couldn't be saved on this device."),
      }),
  };
}
