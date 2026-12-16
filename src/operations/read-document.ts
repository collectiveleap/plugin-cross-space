import * as Effect from 'effect/Effect';

import * as Capability from '@dxos/app-framework/Capability';
import * as Operation from '@dxos/compute/Operation';
import { Database, Obj, type Ref } from '@dxos/echo';
import { URI } from '@dxos/keys';
import * as ClientCapabilities from '@dxos/plugin-client/ClientCapabilities';

import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';

type Document = Obj.Unknown & { content?: Ref.Ref<Obj.Unknown & { content?: string }> };

/**
 * PLUGIN.mdl F-1.5: reads a document from its own space, which the database skill's read tool cannot reach.
 *
 * It reads any document whose address it is given, and does not check the document is in the chat's context: the check
 * needs Assistant's `Harness`, which Composer Preview's build does not export. PLUGIN.mdl T-8 holds because an agent
 * learns a document's address only from its context, and the plugin gives it no tool that finds one by name.
 */
const handler: Operation.WithHandler<typeof CrossSpaceOperation.ReadDocument> = CrossSpaceOperation.ReadDocument.pipe(
  Operation.withHandler(
    Effect.fnUntraced(function* ({ document }) {
      const address = document.trim();
      const spaceId = address.match(/^echo:\/\/([^/]+)\//)?.[1];
      const client = yield* Capability.get(ClientCapabilities.Client);
      const space = client.spaces.get().find((space) => space.id === spaceId);
      if (!space || !space.isOpen) {
        return yield* Effect.fail(new Error(`The space of ${address} is not open on this device.`));
      }
      yield* Effect.promise(() => space.waitUntilReady());

      return yield* Effect.gen(function* () {
        const found = (yield* Database.load(space.db.makeRef<Document>(URI.make(address)))) as Document;
        const text = found.content ? yield* Database.load(found.content) : undefined;
        return { name: Obj.getLabel(found) ?? '', content: text?.content ?? '' };
      }).pipe(Effect.provide(Database.layer(space.db)));
    }),
  ),
);

export default handler;
