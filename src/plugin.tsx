import * as Plugin from '@dxos/app-framework/Plugin';
import * as AppCapability from '@dxos/app-toolkit/AppCapability';

import config from '../dx.config.ts';

export const meta = Plugin.getMetaFromConfig(config);

export default Plugin.define(meta).pipe(
  // Ships PLUGIN.mdl, so the registry's detail view can open the spec.
  Plugin.addModule(
    AppCapability.pluginAsset({
      pluginId: meta.profile.key,
      path: 'PLUGIN.mdl',
      content: () => import('../PLUGIN.mdl?raw'),
      mimeType: 'application/x-mdl',
    }),
  ),
  Plugin.make,
);
