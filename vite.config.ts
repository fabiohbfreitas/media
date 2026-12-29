import { defineConfig } from 'vite-plus';

export default defineConfig({
  lint: {
    ignorePatterns: [
      '**/.next/**',
      '**/.sst/**',
      '**/.open-next/**',
      '**/dist/**',
      '**/next-env.d.ts',
    ],
  },
  fmt: {
    singleQuote: true,
    semi: true,
    ignorePatterns: [
      '**/.next/**',
      '**/.sst/**',
      '**/.open-next/**',
      '**/dist/**',
      '**/next-env.d.ts',
      'pnpm-lock.yaml',
    ],
  },
  run: {
    tasks: {
      build: {
        command: 'pnpm -r --if-present build',
      },
      typecheck: {
        command: 'pnpm -r --if-present typecheck',
      },
      test: {
        command: 'pnpm -r --if-present test',
      },
    },
  },
});
