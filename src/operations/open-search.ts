import * as Effect from 'effect/Effect';

import * as LayoutOperation from '@dxos/app-toolkit/LayoutOperation';
import * as Operation from '@dxos/compute/Operation';

import { SEARCH_DIALOG } from '../constants.ts';
import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';

const handler: Operation.WithHandler<typeof CrossSpaceOperation.OpenSearch> = CrossSpaceOperation.OpenSearch.pipe(
  Operation.withHandler(
    Effect.fnUntraced(function* ({ spaceId, query, placement, choiceId }) {
      yield* Operation.invoke(LayoutOperation.UpdateDialog, {
        subject: SEARCH_DIALOG,
        blockAlign: 'start',
        props: { spaceId, query, placement, choiceId },
      });
    }),
  ),
);

export default handler;
