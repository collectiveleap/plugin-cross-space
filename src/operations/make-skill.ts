import * as Effect from 'effect/Effect';

import * as Capability from '@dxos/app-framework/Capability';
import * as LayoutOperation from '@dxos/app-toolkit/LayoutOperation';
import * as Operation from '@dxos/compute/Operation';
import { Obj } from '@dxos/echo';
import { log } from '@dxos/log';
import * as ClientCapabilities from '@dxos/plugin-client/ClientCapabilities';

import { SKILL_DIALOG } from '../constants.ts';
import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';
import * as MarkdownCapabilities from '../types/MarkdownCapabilities.ts';

/** PLUGIN.mdl F-3.1: opens the dialog that names the skill, starting with the name of the document being written. */
const handler: Operation.WithHandler<typeof CrossSpaceOperation.MakeSkill> = CrossSpaceOperation.MakeSkill.pipe(
  Operation.withHandler(
    Effect.fnUntraced(function* ({ subject }) {
      const editors = yield* Capability.get(MarkdownCapabilities.EditorViews);
      const client = yield* Capability.get(ClientCapabilities.Client);
      const entry = editors.get(subject) ?? editors.getByDocumentId(subject);
      // Markdown names the document by its address (echo://<space>/<object>).
      const document = entry
        ? yield* Effect.promise(() => client.graph.makeRef<Obj.Unknown>(entry.documentId as never).tryLoad())
        : undefined;
      if (!document) {
        log.warn('no document to make a skill from', { subject });
        return;
      }

      yield* Operation.invoke(LayoutOperation.UpdateDialog, {
        subject: SKILL_DIALOG,
        props: { document: Obj.getURI(document), name: Obj.getLabel(document) ?? '' },
      });
    }),
  ),
);

export default handler;
