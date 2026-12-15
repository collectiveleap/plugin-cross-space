import { describe, expect, test } from 'vitest';

import * as Harness from '@dxos/plugin-testing/Harness';

import CrossSpacePlugin, { meta } from './plugin.tsx';

describe('CrossSpacePlugin', () => {
  test('loads in a headless Composer', async () => {
    await using harness = await Harness.createComposerTestApp({ plugins: [CrossSpacePlugin()] });

    expect(harness.manager.getEnabled()).toContain(meta.profile.key);
    expect(harness.manager.getFailed()).toEqual([]);
  });
});
