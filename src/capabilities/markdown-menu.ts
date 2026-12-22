import * as Effect from 'effect/Effect';

import * as Capability from '@dxos/app-framework/Capability';

import config from '../../dx.config.ts';
import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';
import * as MarkdownCapabilities from '../types/MarkdownCapabilities.ts';

/** PLUGIN.mdl F-1.2, F-1.3, F-3.1, F-3.7: the "/" menu of a Markdown document offers the search over every space, to place a link or content. */
export default Capability.makeModule(
  Effect.fnUntraced(function* () {
    const group = { id: config.plugin.key, label: config.plugin.name };
    // A pair, as Markdown's own "/" menu offers "Inline link" and "Inline object" for the current space.
    return [
      Capability.contribute(MarkdownCapabilities.MenuExtension, {
        id: `${config.plugin.key}.command.placeLink`,
        label: 'Link to a document from another space',
        icon: 'ph--link--regular',
        group,
        order: 0,
        operation: CrossSpaceOperation.SearchToPlaceLink,
      }),
      Capability.contribute(MarkdownCapabilities.MenuExtension, {
        id: `${config.plugin.key}.command.placeContent`,
        label: 'Content of a document from another space',
        icon: 'ph--lego--regular',
        group,
        order: 1,
        operation: CrossSpaceOperation.SearchToPlaceContent,
      }),
      // PLUGIN.mdl F-3.1.
      Capability.contribute(MarkdownCapabilities.MenuExtension, {
        id: `${config.plugin.key}.command.makeSkill`,
        label: 'Make this document a skill',
        icon: 'ph--student--regular',
        group,
        order: 2,
        operation: CrossSpaceOperation.MakeSkill,
      }),
      // PLUGIN.mdl F-3.7.
      Capability.contribute(MarkdownCapabilities.MenuExtension, {
        id: `${config.plugin.key}.command.removeSkill`,
        label: 'Stop using this document as a skill',
        icon: 'ph--student--regular',
        group,
        order: 3,
        operation: CrossSpaceOperation.RemoveSkill,
      }),
    ];
  }),
);
