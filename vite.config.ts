/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { TanStackRouterVite } from '@tanstack/router-plugin/vite';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
import { createReadStream, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
const dirname =
  typeof __dirname !== 'undefined'
    ? __dirname
    : path.dirname(fileURLToPath(import.meta.url));

// Cross-origin isolation for multi-threaded Stockfish (ARCHITECTURE.md §12).
// Every response needs these: dev, preview, Storybook and the host.
const isolationHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

// Stockfish finds its .wasm by its own file name and starts its threads from
// its own URL, so the files are served as they are, unhashed, under /engine/.
const ENGINE_FILES = [
  'stockfish-19-lite.js',
  'stockfish-19-lite.wasm',
  'stockfish-19-lite-single.js',
  'stockfish-19-lite-single.wasm',
];

function engineAssets(): Plugin {
  const require = createRequire(import.meta.url);
  const source = (file: string) => require.resolve(`stockfish/bin/${file}`);
  return {
    name: 'passant-engine-assets',
    configureServer(server) {
      server.middlewares.use('/engine', (req, res, next) => {
        const file = req.url?.slice(1).split('?')[0] ?? '';
        if (!ENGINE_FILES.includes(file)) return next();
        for (const [name, value] of Object.entries(isolationHeaders)) {
          res.setHeader(name, value);
        }
        res.setHeader(
          'Content-Type',
          file.endsWith('.wasm') ? 'application/wasm' : 'text/javascript',
        );
        createReadStream(source(file)).pipe(res);
      });
    },
    generateBundle() {
      for (const file of ENGINE_FILES) {
        this.emitFile({
          type: 'asset',
          fileName: `engine/${file}`,
          source: readFileSync(source(file)),
        });
      }
    },
  };
}

// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
export default defineConfig({
  server: { headers: isolationHeaders },
  preview: { headers: isolationHeaders },
  resolve: {
    alias: {
      '@': path.resolve(dirname, 'src'),
    },
  },
  plugins: [
    TanStackRouterVite({ autoCodeSplitting: true }),
    react(),
    tailwindcss(),
    engineAssets(),
  ],
  test: {
    projects: [
      {
        extends: true,
        plugins: [
          // The plugin will run tests for the stories defined in your Storybook config
          // See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
          storybookTest({
            configDir: path.join(dirname, '.storybook'),
          }),
        ],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [
              {
                browser: 'chromium',
              },
            ],
          },
        },
      },
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'jsdom',
          globals: true,
          setupFiles: [path.join(dirname, 'src/test/setup.ts')],
          include: ['src/**/*.test.{ts,tsx}'],
        },
      },
    ],
  },
});
