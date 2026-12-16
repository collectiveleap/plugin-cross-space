import * as Effect from 'effect/Effect';

import * as Operation from '@dxos/compute/Operation';

import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';

// The search opens in the space the person is working in; the dialog finds it as the active space.
export const searchToPlaceLink: Operation.WithHandler<typeof CrossSpaceOperation.SearchToPlaceLink> =
  CrossSpaceOperation.SearchToPlaceLink.pipe(
    Operation.withHandler(
      Effect.fnUntraced(function* ({ subject, head }) {
        yield* Operation.invoke(CrossSpaceOperation.OpenSearch, { placement: { subject, head, as: 'link' } });
      }),
    ),
  );

export const searchToPlaceContent: Operation.WithHandler<typeof CrossSpaceOperation.SearchToPlaceContent> =
  CrossSpaceOperation.SearchToPlaceContent.pipe(
    Operation.withHandler(
      Effect.fnUntraced(function* ({ subject, head }) {
        yield* Operation.invoke(CrossSpaceOperation.OpenSearch, { placement: { subject, head, as: 'content' } });
      }),
    ),
  );
