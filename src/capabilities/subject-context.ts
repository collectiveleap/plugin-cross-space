import * as Effect from 'effect/Effect';

import * as Capability from '@dxos/app-framework/Capability';
import { Database, Obj, type Ref } from '@dxos/echo';
import { URI } from '@dxos/keys';
import * as AssistantCapabilities from '@dxos/plugin-assistant/AssistantCapabilities';

import { skillRef } from '../skill.ts';

// Markdown documents, named by type rather than by importing the type from `@dxos/plugin-markdown`, which pulls in a
// module Composer does not provide to plugins (`@dxos/ui-editor/types`).
const MARKDOWN_DOCUMENT = 'org.dxos.type.document';

// A document placed as a link, `[name](echo://…)`, or as content, `![name](echo://…)`: the address it is placed by.
const PLACED = /\]\((echo:\/\/[^)\s]+)\)/g;

/** The addresses of the documents from other spaces placed in `text`, each once, in the order they first appear. */
export const placedFromOtherSpaces = (text: string, spaceId: string): URI.URI[] => {
  const addresses = [...text.matchAll(PLACED)].map(([, address]) => address);
  return [...new Set(addresses)]
    .filter((address) => !address.startsWith(`echo://${spaceId}/`))
    .map((address) => URI.make(address));
};

/**
 * PLUGIN.mdl F-1.5, D-3: a chat opened on a Markdown document gets, in its context, each document from another space
 * placed in it, with the plugin's tool for reading them.
 */
export default Capability.makeModule(
  Effect.fnUntraced(function* () {
    return Capability.contribute(AssistantCapabilities.SubjectContext, {
      appliesTo: (subject) => Obj.getTypename(subject) === MARKDOWN_DOCUMENT,
      getBindings: Effect.fnUntraced(function* ({ subject }) {
        const spaceId = Obj.getDatabase(subject)?.spaceId;
        const content = (subject as { content?: Ref.Ref<Obj.Unknown & { content?: string }> }).content;
        if (!spaceId || !content) {
          return {};
        }
        const text = yield* Database.load(content).pipe(
          Effect.map((text) => text.content ?? ''),
          Effect.catchTag('EntityNotFoundError', () => Effect.succeed('')),
        );
        const objects = yield* Effect.forEach(placedFromOtherSpaces(text, spaceId), (address) =>
          Database.makeRef<Obj.Unknown>(address),
        );
        // The plugin's read tool comes with them: the agent's own read tool cannot reach another space.
        return objects.length > 0 ? { objects, skills: [skillRef()] } : {};
      }),
    });
  }),
);
