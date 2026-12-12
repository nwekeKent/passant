import type { Meta, StoryObj } from '@storybook/tanstack-react';

import { Button } from '@/components/ui/button';

import { BottomTabs } from './bottom-tabs';
import { NavRail } from './nav-rail';
import { NavSidebar } from './nav-sidebar';
import { PageHeader } from './page-header';
import { TopBar } from './top-bar';

const meta = {
  title: 'Layouts/App shell',
  parameters: { layout: 'fullscreen' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sidebar: Story = {
  render: () => (
    <div className="h-[520px]">
      <NavSidebar studyDue={6} />
    </div>
  ),
};

export const Rail: Story = {
  name: 'Icon rail (focus mode)',
  render: () => (
    <div className="h-[520px]">
      <NavRail studyDue={6} />
    </div>
  ),
};

export const Tablet: Story = {
  name: 'Top bar (640–899px)',
  render: () => <TopBar studyDue={6} />,
};

export const Phone: Story = {
  name: 'Bottom tabs (under 640px)',
  render: () => (
    <div className="max-w-[390px]">
      <BottomTabs studyDue={6} />
    </div>
  ),
};

export const Header: Story = {
  render: () => (
    <PageHeader
      breadcrumb="Books › My System"
      title="Chapter 3 · The passed pawn"
      actions={
        <>
          <Button>Paste moves</Button>
          <Button variant="primary">Keep reading</Button>
        </>
      }
    />
  ),
};
