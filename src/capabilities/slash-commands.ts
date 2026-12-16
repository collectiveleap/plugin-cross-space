import * as Effect from 'effect/Effect';

import * as Capability from '@dxos/app-framework/Capability';
import type * as SlashCommand from '@dxos/assistant-toolkit/SlashCommand';
import * as AssistantCapabilities from '@dxos/plugin-assistant/AssistantCapabilities';

import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';

/** PLUGIN.mdl F-1.2: in an assistant session, "/cross-space" opens the search over every space. */
const commands: SlashCommand.SlashCommand[] = [
  {
    command: '/cross-space',
    description: 'Search for a document in every space',
    chatOnly: true,
    execute: async (args, { db, invoke }) => {
      const { error } = await invoke(CrossSpaceOperation.OpenSearch, { spaceId: db.spaceId, query: args || undefined });
      return error ?? {};
    },
  },
];

export default Capability.makeModule(
  Effect.fnUntraced(function* () {
    return Capability.contribute(AssistantCapabilities.SlashCommands, commands);
  }),
);
