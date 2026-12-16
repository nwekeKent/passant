import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { useOpenSample } from '@/features/books';

/** Bring the sample chapter back after it's been removed (X1). */
export function SampleSection() {
  const { openSample, isPending } = useOpenSample();
  return (
    <Card>
      <CardHeader title="Sample chapter" />
      <CardBody className="flex flex-wrap items-center gap-4 px-4 py-3.5">
        <p className="min-w-0 flex-1 basis-60 text-dim">
          Three short games with notes, to try the reader on. If you removed it
          from your shelf, this adds it again.
        </p>
        <Button disabled={isPending} onClick={openSample}>
          Open the sample
        </Button>
      </CardBody>
    </Card>
  );
}
