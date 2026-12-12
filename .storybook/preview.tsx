import type { Decorator, Preview } from '@storybook/tanstack-react';

import '@/index.css';

type ThemeGlobal = 'both' | 'light' | 'dark';

function Pane({
  dark,
  children,
}: {
  dark: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`${dark ? 'dark' : ''} flex-1 bg-background p-6 text-body text-foreground`}
      data-theme-pane={dark ? 'dark' : 'light'}
    >
      {children}
    </div>
  );
}

// Every story renders in both themes side by side unless the toolbar says
// otherwise (DESIGN_SYSTEM.md: both themes, every time).
const withTheme: Decorator = (Story, context) => {
  const theme = (context.globals.theme ?? 'both') as ThemeGlobal;
  if (theme === 'both') {
    return (
      <div className="flex min-h-screen flex-col md:flex-row">
        <Pane dark={false}>
          <Story />
        </Pane>
        <Pane dark>
          <Story />
        </Pane>
      </div>
    );
  }
  return (
    <div className="min-h-screen">
      <Pane dark={theme === 'dark'}>
        <Story />
      </Pane>
    </div>
  );
};

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Theme',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'both', title: 'Light and dark' },
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'both' },
  decorators: [withTheme],
  parameters: {
    layout: 'fullscreen',
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      // 'error' fails the Storybook tests on any axe violation.
      test: 'error',
      config: {
        rules: [
          // Each story renders twice (light and dark side by side), which
          // duplicates every landmark. These two rules only see that artifact.
          { id: 'landmark-unique', enabled: false },
          { id: 'landmark-no-duplicate-banner', enabled: false },
        ],
      },
    },
  },
};

export default preview;
