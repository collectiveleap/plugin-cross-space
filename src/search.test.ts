import * as Effect from 'effect/Effect';
import { describe, expect, test } from 'vitest';

import { Obj } from '@dxos/echo';
import * as ClientCapabilities from '@dxos/plugin-client/ClientCapabilities';
import * as ClientPlugin from '@dxos/plugin-client/ClientPlugin';
import { initializeIdentity } from '@dxos/plugin-client/testing';
import * as Markdown from '@dxos/plugin-markdown/Markdown';
import * as Harness from '@dxos/plugin-testing/Harness';

import CrossSpacePlugin from './plugin.tsx';
import * as CrossSpaceOperation from './types/CrossSpaceOperation.ts';

describe('PLUGIN.mdl T-1: The search offers documents from every space', () => {
  test('both documents are offered, in one list, the current space first', async () => {
    await using harness = await Harness.createComposerTestApp({
      plugins: [ClientPlugin.make({ types: [Markdown.Document] }), CrossSpacePlugin()],
    });
    const client = harness.get(ClientCapabilities.Client);
    await Effect.runPromise(initializeIdentity(client));

    const makeSpace = async (name: string) => {
      const space = await client.spaces.create();
      await space.waitUntilReady();
      Obj.update(space.properties, (properties) => {
        properties.name = name;
      });
      return space;
    };

    // given: the person is a member of the spaces "Work" and "Research"
    const work = await makeSpace('Work');
    const research = await makeSpace('Research');
    // and: "Research" holds a document named "Pricing notes"
    research.db.add(Markdown.make({ name: 'Pricing notes' }));
    // and: "Work" holds a document named "Pricing plan"
    work.db.add(Markdown.make({ name: 'Pricing plan' }));
    await Promise.all([work.db.flush(), research.db.flush()]);

    // when: the person, working in "Work", types "Pricing" in the search
    const { results } = await harness.invoke(CrossSpaceOperation.Search, { query: 'Pricing', spaceId: work.id });

    // then: both documents are offered, in one list
    // and: "Pricing plan", from the current space, is listed first
    expect(results.map(({ label, spaceName }) => [label, spaceName])).toEqual([
      ['Pricing plan', 'Work'],
      ['Pricing notes', 'Research'],
    ]);
  });
});
