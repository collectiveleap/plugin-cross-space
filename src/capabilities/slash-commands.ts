import * as Effect from 'effect/Effect';

import * as Capability from '@dxos/app-framework/Capability';
import type * as SlashCommand from '@dxos/assistant-toolkit/SlashCommand';
import { type Obj, Ref } from '@dxos/echo';
import { URI } from '@dxos/keys';
import * as AssistantCapabilities from '@dxos/plugin-assistant/AssistantCapabilities';

import { awaitChoice } from '../choices.ts';
import { skillRef } from '../skill.ts';
import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';

/**
 * PLUGIN.mdl F-1.2, F-1.4: in an assistant session, "/cross-space" opens the search over every space, and adds the
 * chosen document to the session's context, as Assistant's own skill commands add a skill.
 */
const commands: SlashCommand.SlashCommand[] = [
  {
    command: '/cross-space',
    description: 'Search for a document in every space',
    chatOnly: true,
    execute: async (args, { db, invoke, binder }) => {
      if (!binder) {
        return new Error('A document can be added only to a conversation.');
      }
      const { choiceId, chosen } = awaitChoice();
      const { error } = await invoke(CrossSpaceOperation.OpenSearch, {
        spaceId: db.spaceId,
        query: args || undefined,
        choiceId,
      });
      if (error) {
        return error;
      }
      const document = await chosen;
      if (!document) {
        return {};
      }
      // The plugin's read tool comes with it: the agent's own read tool cannot reach another space (F-1.5).
      await binder.bind({ skills: [skillRef()], objects: [Ref.fromURI(URI.make(document.uri)) as Ref.Ref<Obj.Unknown>] });
      return { summary: `Added ${document.label} to context.` };
    },
  },
];

export default Capability.makeModule(
  Effect.fnUntraced(function* () {
    return Capability.contribute(AssistantCapabilities.SlashCommands, commands);
  }),
);
