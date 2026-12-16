import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

import { composerPlugin } from '@dxos/app-framework/vite-plugin';

export default defineConfig({
  plugins: [...composerPlugin({ entry: 'src/plugin.tsx' }), react()],
  build: { outDir: 'dist' },
  // The packages the plugin bundles rather than takes from Composer, imported only by modules that load later. Vite
  // prepares them at startup, so it never prepares them again mid-session, which makes it answer "outdated" (504) to
  // a page that loaded before, and Composer then fails to load the plugin.
  optimizeDeps: {
    include: [
      '@dxos/plugin-assistant/AssistantCapabilities',
      '@dxos/plugin-client/ClientCapabilities',
      '@dxos/react-ui-search',
    ],
  },
});
