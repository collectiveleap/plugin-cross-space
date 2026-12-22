import * as Effect from 'effect/Effect';

import * as Capabilities from '@dxos/app-framework/Capabilities';
import * as Capability from '@dxos/app-framework/Capability';
import * as Operation from '@dxos/compute/Operation';
import * as OperationHandlerSet from '@dxos/compute/OperationHandlerSet';

import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';

export default Capability.makeModule(
  Effect.fnUntraced(function* () {
    return Capability.contribute(
      Capabilities.OperationHandler,
      OperationHandlerSet.lazy([
        CrossSpaceOperation.Search.pipe(Operation.lazyHandler(() => import('../operations/search.ts'))),
        CrossSpaceOperation.OpenSearch.pipe(Operation.lazyHandler(() => import('../operations/open-search.ts'))),
        CrossSpaceOperation.Place.pipe(Operation.lazyHandler(() => import('../operations/place.ts'))),
        CrossSpaceOperation.Choose.pipe(Operation.lazyHandler(() => import('../operations/choose.ts'))),
        CrossSpaceOperation.ReadDocument.pipe(Operation.lazyHandler(() => import('../operations/read-document.ts'))),
        CrossSpaceOperation.MakeSkill.pipe(Operation.lazyHandler(() => import('../operations/make-skill.ts'))),
        CrossSpaceOperation.AddSkill.pipe(Operation.lazyHandler(() => import('../operations/add-skill.ts'))),
        CrossSpaceOperation.RemoveSkill.pipe(Operation.lazyHandler(() => import('../operations/remove-skill.ts'))),
        CrossSpaceOperation.SearchToPlaceLink.pipe(
          Operation.lazyHandler(() =>
            import('../operations/search-to-place.ts').then(({ searchToPlaceLink }) => ({ default: searchToPlaceLink })),
          ),
        ),
        CrossSpaceOperation.SearchToPlaceContent.pipe(
          Operation.lazyHandler(() =>
            import('../operations/search-to-place.ts').then(({ searchToPlaceContent }) => ({
              default: searchToPlaceContent,
            })),
          ),
        ),
      ]),
    );
  }),
);
