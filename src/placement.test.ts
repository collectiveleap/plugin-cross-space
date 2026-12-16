import * as Effect from 'effect/Effect';
import { describe, expect, test } from 'vitest';

import * as ActivationEvents from '@dxos/app-framework/ActivationEvents';
import * as Capability from '@dxos/app-framework/Capability';
import * as Plugin from '@dxos/app-framework/Plugin';
import { Obj } from '@dxos/echo';
import * as ClientCapabilities from '@dxos/plugin-client/ClientCapabilities';
import * as ClientPlugin from '@dxos/plugin-client/ClientPlugin';
import { initializeIdentity } from '@dxos/plugin-client/testing';
import * as Markdown from '@dxos/plugin-markdown/Markdown';
import * as MarkdownCapabilities from '@dxos/plugin-markdown/MarkdownCapabilities';
import * as Harness from '@dxos/plugin-testing/Harness';
import { EditorState, type EditorView } from '@dxos/ui-editor';

import CrossSpacePlugin from './plugin.tsx';
import * as CrossSpaceOperation from './types/CrossSpaceOperation.ts';

const EDITOR = 'q1-plan-editor';

/**
 * Stands in for Markdown's registry of open editors, which the headless app lacks: one editor, open on "Q1 plan",
 * holding `text`. It keeps the editor's text without drawing it, which is all placing a document changes.
 */
const makeEditor = (text: string) => {
  let state = EditorState.create({ doc: text });
  const view = {
    get state() {
      return state;
    },
    dispatch: (spec: Parameters<EditorState['update']>[0]) => {
      state = state.update(spec).state;
    },
  } as unknown as EditorView;

  const plugin = Plugin.define({ profile: { key: 'test.editors', name: 'Editors' } }).pipe(
    Plugin.addModule({
      id: 'editors',
      activatesOn: ActivationEvents.Startup,
      provides: [MarkdownCapabilities.EditorViews],
      activate: () =>
        Effect.succeed([
          Capability.contribute(MarkdownCapabilities.EditorViews, {
            register: () => {},
            unregister: () => {},
            get: (id: string) => (id === EDITOR ? { view, documentId: 'q1-plan' } : undefined),
            getByDocumentId: () => undefined,
          }),
        ]),
    }),
    Plugin.make,
  );
  return { plugin, text: () => state.doc.toString() };
};

/** given: the person is writing "Q1 plan" in "Work", and "Research" holds a document named "Pricing notes". */
const setup = async (text: string) => {
  const editor = makeEditor(text);
  const harness = await Harness.createComposerTestApp({
    plugins: [ClientPlugin.make({ types: [Markdown.Document] }), editor.plugin(), CrossSpacePlugin()],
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
  const work = await makeSpace('Work');
  const research = await makeSpace('Research');
  const notes = research.db.add(Markdown.make({ name: 'Pricing notes', content: 'Discount at most 10%.' }));
  await research.db.flush();

  // The person finds "Pricing notes" with the search.
  const { results } = await harness.invoke(CrossSpaceOperation.Search, { query: 'Pricing notes', spaceId: work.id });
  const [chosen] = results;
  expect(chosen).toMatchObject({ label: 'Pricing notes', uri: Obj.getURI(notes) });
  return { harness, editor, chosen, uri: Obj.getURI(notes) };
};

describe('PLUGIN.mdl F-1.3: placing a document from another space', () => {
  test('T-2: placed as its content, "Pricing notes" is placed at that point in "Q1 plan"', async () => {
    const { harness, editor, chosen, uri } = await setup('Costs\n');
    await using _ = harness;

    // when: the person chooses "Pricing notes" from the search, to show its content
    await harness.invoke(CrossSpaceOperation.Place, {
      subject: EDITOR,
      head: 'Costs\n'.length,
      as: 'content' as const,
      uri: chosen.uri,
      label: chosen.label,
    });

    // then: "Pricing notes" is placed at that point in "Q1 plan", on a line of its own, as content
    expect(editor.text()).toBe(`Costs\n![Pricing notes](${uri})\n`);
  });

  test('T-3: placed as a link, a link named "Pricing notes" is placed at that point in "Q1 plan"', async () => {
    const { harness, editor, chosen, uri } = await setup('See  for the numbers.');
    await using _ = harness;

    // when: the person chooses "Pricing notes" from the search, as a link
    await harness.invoke(CrossSpaceOperation.Place, {
      subject: EDITOR,
      head: 'See '.length,
      as: 'link' as const,
      uri: chosen.uri,
      label: chosen.label,
    });

    // then: a link named "Pricing notes" is placed at that point in "Q1 plan"
    expect(editor.text()).toBe(`See [Pricing notes](${uri})  for the numbers.`);
  });
});
