import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/tanstack-react';

import type { Fixes } from '@/lib/parser';
import { parseText } from '@/lib/parser/parse';

import { ReadResults } from './read-results';

function Demo({ text }: { text: string }) {
  const [fixes, setFixes] = useState<Fixes>({});
  const [current, setCurrent] = useState<string>();
  return (
    <div className="max-w-lg">
      <ReadResults
        result={parseText(text, { fixes })}
        fixes={fixes}
        currentId={current}
        onSelect={setCurrent}
        onFix={(start, fix) => {
          const { [start]: _old, ...rest } = fixes;
          setFixes(fix === undefined ? rest : { ...rest, [start]: fix });
        }}
      />
    </div>
  );
}

const meta = {
  title: 'Books/ReadResults',
  component: Demo,
} satisfies Meta<typeof Demo>;
export default meta;
type Story = StoryObj<typeof meta>;

export const EveryState: Story = {
  args: {
    text: '1.e4 e5 2.f4 ex f4 3.Nf3 (3.Bc4 Qh4+ 4.Kf1) g5\n87\nThe main line. 4.h4 g4 5.Nz5 Nf6 6.Bc4 d5',
  },
};
export const AllRead: Story = {
  args: { text: '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4' },
};
