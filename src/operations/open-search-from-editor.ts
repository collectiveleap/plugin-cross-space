import * as Effect from 'effect/Effect';

import * as Operation from '@dxos/compute/Operation';

import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';

// The editor's position is not used yet: placing the chosen document (PLUGIN.mdl F-1.3) will need it.
const handler: Operation.WithHandler<typeof CrossSpaceOperation.OpenSearchFromEditor> =
  CrossSpaceOperation.OpenSearchFromEditor.pipe(
    Operation.withHandler(
      Effect.fnUntraced(function* () {
        yield* Operation.invoke(CrossSpaceOperation.OpenSearch, {});
      }),
    ),
  );

export default handler;
