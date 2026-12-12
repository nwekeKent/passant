import type { Meta, StoryObj } from '@storybook/tanstack-react';
import { GearIcon } from '@phosphor-icons/react';

import { Button } from './button';

const meta = {
  title: 'UI/Button',
  component: Button,
  args: { children: 'Keep reading', variant: 'primary', size: 'md' },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary' } };
export const Ghost: Story = { args: { variant: 'ghost' } };
export const Link: Story = { args: { variant: 'link' } };
export const Danger: Story = {
  args: { variant: 'danger', children: 'Delete note' },
};
export const Icon: Story = {
  args: {
    variant: 'ghost',
    size: 'icon',
    'aria-label': 'Settings',
    children: <GearIcon aria-hidden />,
  },
};
