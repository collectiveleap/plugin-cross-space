import * as Effect from 'effect/Effect';

import * as Operation from '@dxos/compute/Operation';

import { settleChoice } from '../choices.ts';
import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';

const handler: Operation.WithHandler<typeof CrossSpaceOperation.Choose> = CrossSpaceOperation.Choose.pipe(
  Operation.withHandler((input) => Effect.sync(() => settleChoice(input))),
);

export default handler;
