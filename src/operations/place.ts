import * as Effect from 'effect/Effect';

import * as Capability from '@dxos/app-framework/Capability';
import * as Operation from '@dxos/compute/Operation';
import { log } from '@dxos/log';
import { insertAtCursor, insertAtLineStart } from '@dxos/ui-editor';

import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';
import * as MarkdownCapabilities from '../types/MarkdownCapabilities.ts';

// A name is free text: an unescaped "]" or line break would end the link early. As Composer's own link search escapes it.
const escapeLabel = (label: string): string => label.replace(/[[\]]/g, '\\$&').replace(/\s*\r?\n\s*/g, ' ');

/**
 * PLUGIN.mdl F-1.3: places the document as Composer's own link search does — a link at the cursor, or its content
 * ("!" before the link) on a line of its own — so Markdown draws it as it draws a document from the current space.
 */
const handler: Operation.WithHandler<typeof CrossSpaceOperation.Place> = CrossSpaceOperation.Place.pipe(
  Operation.withHandler(
    Effect.fnUntraced(function* ({ subject, head, as, uri, label }) {
      const editors = yield* Capability.get(MarkdownCapabilities.EditorViews);
      const entry = editors.get(subject) ?? editors.getByDocumentId(subject);
      if (!entry) {
        log.warn('no editor to place the document in', { subject });
        return;
      }

      const link = `[${escapeLabel(label)}](${uri})`;
      if (as === 'content') {
        insertAtLineStart(entry.view, head, `!${link}\n`);
      } else {
        insertAtCursor(entry.view, head, `${link} `);
      }
    }),
  ),
);

export default handler;
