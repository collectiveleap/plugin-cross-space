import * as Effect from 'effect/Effect';

import * as Capability from '@dxos/app-framework/Capability';

import config from '../../dx.config.ts';
import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';
import * as MarkdownMenu from '../types/MarkdownMenu.ts';

/** PLUGIN.mdl F-1.2: the "/" menu of a Markdown document offers the search over every space. */
export default Capability.makeModule(
  Effect.fnUntraced(function* () {
    return [
      Capability.contribute(MarkdownMenu.MenuExtension, {
        id: `${config.plugin.key}.command.search`,
        label: 'Document from another space',
        icon: 'ph--magnifying-glass--regular',
        group: { id: config.plugin.key, label: config.plugin.name },
        operation: CrossSpaceOperation.OpenSearchFromEditor,
      }),
    ];
  }),
);
