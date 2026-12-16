import type { StorybookConfig } from '@storybook/tanstack-react';
import type { InlineConfig } from 'vite';

// Keep Storybook cross-origin isolated like the app (ARCHITECTURE.md §12).
const isolationHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

type Plugins = InlineConfig['plugins'];
const withoutPwa = (plugins: Plugins): Plugins =>
  plugins
    ?.flat()
    .filter(
      (plugin) =>
        !(
          plugin &&
          'name' in plugin &&
          plugin.name.startsWith('vite-plugin-pwa')
        ),
    );

const config: StorybookConfig = {
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
  addons: [
    '@chromatic-com/storybook',
    '@storybook/addon-vitest',
    '@storybook/addon-a11y',
    '@storybook/addon-docs',
    '@storybook/addon-mcp',
  ],
  framework: '@storybook/tanstack-react',
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    // Storybook isn't installable, and its files are too many to store.
    plugins: withoutPwa(viteConfig.plugins),
    server: {
      ...viteConfig.server,
      headers: { ...viteConfig.server?.headers, ...isolationHeaders },
    },
  }),
};
export default config;
