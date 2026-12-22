import * as Effect from 'effect/Effect';

import * as Capability from '@dxos/app-framework/Capability';
import * as AppCapabilities from '@dxos/app-toolkit/AppCapabilities';
import * as KvsStore from '@dxos/effect/KvsStore';

import * as DocumentSkills from '../types/DocumentSkills.ts';

/**
 * PLUGIN.mdl D-24: the documents made skills are the plugin's settings. Contributed to Composer's settings, which keep
 * every plugin's settings in the settings space, so they follow the person to every device.
 */
export default Capability.makeModule(() =>
  Effect.sync(() => {
    const atom = KvsStore.make({
      key: DocumentSkills.SETTINGS_PREFIX,
      schema: DocumentSkills.Settings,
      defaultValue: () => ({ skills: [] }),
    });

    return [
      Capability.contribute(DocumentSkills.SettingsAtom, atom),
      Capability.contribute(AppCapabilities.Settings, {
        prefix: DocumentSkills.SETTINGS_PREFIX,
        schema: DocumentSkills.Settings,
        atom,
      }),
    ];
  }),
);
