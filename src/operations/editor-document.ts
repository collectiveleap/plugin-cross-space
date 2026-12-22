import * as Effect from 'effect/Effect';

import * as Capability from '@dxos/app-framework/Capability';
import { type Obj } from '@dxos/echo';
import * as ClientCapabilities from '@dxos/plugin-client/ClientCapabilities';

import * as MarkdownCapabilities from '../types/MarkdownCapabilities.ts';

/**
 * The document open in the editor a Markdown "/" menu entry was chosen in. Markdown names it by its address
 * (echo://<space>/<object>), as Composer Preview shows.
 */
export const documentInEditor = Effect.fnUntraced(function* (subject: string) {
  const editors = yield* Capability.get(MarkdownCapabilities.EditorViews);
  const client = yield* Capability.get(ClientCapabilities.Client);
  const entry = editors.get(subject) ?? editors.getByDocumentId(subject);
  if (!entry) {
    return undefined;
  }
  return yield* Effect.promise(() => client.graph.makeRef<Obj.Unknown>(entry.documentId as never).tryLoad());
});
