import { defineConfig } from 'vitest/config';

// Tests run without vite.config.ts: with composerPlugin loaded, `Config2` from
// `@dxos/app-framework/config` is undefined when Vitest imports dx.config.ts.
export default defineConfig({
  test: {
    environment: 'node',
    // Node cannot load @dxos/react-ui-list's import of an @atlaskit directory; Vite resolves the @dxos/react-ui-* packages instead.
    server: { deps: { inline: [/@dxos\/react-ui-/] } },
  },
});
