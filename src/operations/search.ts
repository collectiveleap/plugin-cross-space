import * as Effect from 'effect/Effect';

import * as Capability from '@dxos/app-framework/Capability';
import * as Operation from '@dxos/compute/Operation';
import { DXN, Filter, Obj } from '@dxos/echo';
import * as ClientCapabilities from '@dxos/plugin-client/ClientCapabilities';

import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';

// Markdown documents, named by type rather than by importing the type from `@dxos/plugin-markdown`, which pulls in a
// module Composer does not provide to plugins (`@dxos/ui-editor/types`).
const MARKDOWN_DOCUMENT = DXN.make('org.dxos.type.document');

const handler: Operation.WithHandler<typeof CrossSpaceOperation.Search> = CrossSpaceOperation.Search.pipe(
  Operation.withHandler(
    Effect.fnUntraced(function* ({ query, spaceId }) {
      const client = yield* Capability.get(ClientCapabilities.Client);
      const text = query.trim().toLowerCase();

      // Only open spaces have a database to read; a closed space is skipped.
      const spaces = client.spaces.get().filter((space) => space.isOpen);
      // The current space is searched first, so its documents lead the list.
      const ordered = [
        ...spaces.filter((space) => space.id === spaceId),
        ...spaces.filter((space) => space.id !== spaceId),
      ];

      const perSpace = yield* Effect.forEach(ordered, (space) =>
        Effect.promise(async () => {
          await space.waitUntilReady();
          const documents = await space.db.query(Filter.type(MARKDOWN_DOCUMENT)).run();
          const spaceName = space.properties.name ?? '';
          return documents.flatMap((document): CrossSpaceOperation.SearchResult[] => {
            const label = Obj.getLabel(document) ?? '';
            return label.toLowerCase().includes(text)
              ? [{ uri: Obj.getURI(document), label, spaceId: space.id, spaceName }]
              : [];
          });
        }),
      );

      return { results: perSpace.flat() };
    }),
  ),
);

export default handler;
