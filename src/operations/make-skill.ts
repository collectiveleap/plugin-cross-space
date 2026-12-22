import * as Effect from 'effect/Effect';

import * as LayoutOperation from '@dxos/app-toolkit/LayoutOperation';
import * as Operation from '@dxos/compute/Operation';
import { Obj } from '@dxos/echo';
import { log } from '@dxos/log';

import { SKILL_DIALOG } from '../constants.ts';
import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';
import { documentInEditor } from './editor-document.ts';

/** PLUGIN.mdl F-3.1: opens the dialog that names the skill, starting with the name of the document being written. */
const handler: Operation.WithHandler<typeof CrossSpaceOperation.MakeSkill> = CrossSpaceOperation.MakeSkill.pipe(
  Operation.withHandler(
    Effect.fnUntraced(function* ({ subject }) {
      const document = yield* documentInEditor(subject);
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
