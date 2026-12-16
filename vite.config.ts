/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { TanStackRouterVite } from '@tanstack/router-plugin/vite';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// https://vite.dev/config/
import { createReadStream, readdirSync, readFileSync } from 'node:fs';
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

const require = createRequire(import.meta.url);

// Files a library loads by its own names at run time, so they're served as
// they are, unhashed. Stockfish finds its .wasm and starts its threads from its
// own URL; PDF.js needs fonts, character maps and image decoders.
const pdfRoot = path.dirname(require.resolve('pdfjs-dist/package.json'));
const PDF_DECODERS = /^(jbig2|openjpeg|qcms)/;
const STATIC_FILES = new Map<string, string>([
  ...[
    'stockfish-19-lite.js',
    'stockfish-19-lite.wasm',
    'stockfish-19-lite-single.js',
    'stockfish-19-lite-single.wasm',
  ].map((file): [string, string] => [
    `engine/${file}`,
    require.resolve(`stockfish/bin/${file}`),
  ]),
  ...['cmaps', 'standard_fonts', 'wasm'].flatMap((folder) =>
    readdirSync(path.join(pdfRoot, folder))
      .filter((file) => folder !== 'wasm' || PDF_DECODERS.test(file))
      .map((file): [string, string] => [
        `pdf/${folder}/${file}`,
        path.join(pdfRoot, folder, file),
      ]),
  ),
]);

const CONTENT_TYPES: Record<string, string> = {
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
};

function staticAssets(): Plugin {
  return {
    name: 'passant-static-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = decodeURIComponent(req.url?.slice(1).split('?')[0] ?? '');
        const source = STATIC_FILES.get(name);
        if (!source) return next();
        for (const [header, value] of Object.entries(isolationHeaders)) {
          res.setHeader(header, value);
        }
        res.setHeader(
          'Content-Type',
          CONTENT_TYPES[path.extname(name)] ?? 'application/octet-stream',
        );
        createReadStream(source).pipe(res);
      });
    },
    generateBundle() {
      for (const [fileName, source] of STATIC_FILES) {
        this.emitFile({
          type: 'asset',
          fileName,
          source: readFileSync(source),
        });
      }
    },
  };
}

// Everything the app needs to run offline is stored on the first visit: pages,
// fonts, both engine builds, PDF.js's files and the puzzles (X5).
const pwa = VitePWA({
  registerType: 'prompt',
  manifest: {
    name: 'Passant',
    short_name: 'Passant',
    description: 'Read chess books with the board following along.',
    // The ground of the light theme; index.html has the same.
    theme_color: '#f6f1e7',
    background_color: '#f6f1e7',
    display: 'standalone',
    start_url: '/',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  },
  workbox: {
    globPatterns: [
      '**/*.{js,mjs,css,html,svg,png,wasm,woff2,csv,json,bcmap,pfb,ttf}',
    ],
    maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
    cleanupOutdatedCaches: true,
  },
});

// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
const { version } = JSON.parse(
  readFileSync(path.join(dirname, 'package.json'), 'utf8'),
) as { version: string };

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(version) },
  build: {
    rolldownOptions: {
      treeshake: {
        // None of these does anything until it's called, so a page gets only
        // what it uses of them (ARCHITECTURE.md §14).
        moduleSideEffects: [
          { test: /ts-fsrs|srs-kit/, sideEffects: false },
          {
            test: /^(?!.*node_modules).*\/src\/(lib|features)\/.*\.tsx?$/,
            sideEffects: false,
          },
        ],
      },
    },
  },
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
    staticAssets(),
    pwa,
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
