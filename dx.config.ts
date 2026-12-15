import { Config2 } from '@dxos/app-framework/config';

export default Config2.make({
  plugin: {
    key: 'com.collectiveleap.plugin.crossSpace',
    name: 'Cross-space',
    description: 'Bring a document from another of your spaces into the space you are working in.',
    source: 'https://github.com/collectiveleap/plugin-cross-space',
    spec: 'PLUGIN.mdl',
  },
});
