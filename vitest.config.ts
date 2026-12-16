import { defineConfig } from 'vitest/config';

// Tests run without vite.config.ts: with composerPlugin loaded, `Config2` from
// `@dxos/app-framework/config` is undefined when Vitest imports dx.config.ts.
export default defineConfig({
  test: {
    environment: 'node',
    // The Playwright tests in e2e/ run in a browser, not in Vitest.
    include: ['src/**/*.test.ts'],
    // Node cannot load @dxos/react-ui-list's import of an @atlaskit directory; Vite resolves the @dxos/react-ui-* packages instead.
    server: { deps: { inline: [/@dxos\/react-ui-/] } },
  },
});
