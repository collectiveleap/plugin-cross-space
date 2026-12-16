import * as Effect from 'effect/Effect';
import { describe, expect, test } from 'vitest';

import * as ActivationEvents from '@dxos/app-framework/ActivationEvents';
import * as Capabilities from '@dxos/app-framework/Capabilities';
import * as Capability from '@dxos/app-framework/Capability';
import * as Plugin from '@dxos/app-framework/Plugin';
import * as AiContext from '@dxos/assistant/AiContext';
import * as LayoutOperation from '@dxos/app-toolkit/LayoutOperation';
import type * as SlashCommand from '@dxos/assistant-toolkit/SlashCommand';
import * as Operation from '@dxos/compute/Operation';
import * as OperationHandlerSet from '@dxos/compute/OperationHandlerSet';
import { Database, Feed, Obj, Ref } from '@dxos/echo';
import * as AssistantCapabilities from '@dxos/plugin-assistant/AssistantCapabilities';
import * as ClientCapabilities from '@dxos/plugin-client/ClientCapabilities';
import * as ClientPlugin from '@dxos/plugin-client/ClientPlugin';
import { initializeIdentity } from '@dxos/plugin-client/testing';
import * as Markdown from '@dxos/plugin-markdown/Markdown';
import * as Harness from '@dxos/plugin-testing/Harness';

import { SEARCH_DIALOG } from './constants.ts';
import CrossSpacePlugin from './plugin.tsx';
import * as CrossSpaceOperation from './types/CrossSpaceOperation.ts';

type DialogInput = Operation.Definition.Input<typeof LayoutOperation.UpdateDialog>;

/** Stands in for Composer's layout, which the headless app lacks: records each dialog request. */
const makeDialogRecorder = () => {
  const opened: DialogInput[] = [];
  const plugin = Plugin.define({ profile: { key: 'test.dialogRecorder', name: 'Dialog recorder' } }).pipe(
    Plugin.addModule({
      id: 'dialogRecorder',
      activatesOn: ActivationEvents.Startup,
      provides: [Capabilities.OperationHandler],
      activate: () =>
        Effect.succeed([
          Capability.contribute(
            Capabilities.OperationHandler,
            OperationHandlerSet.make(
              LayoutOperation.UpdateDialog.pipe(
                Operation.withHandler((input) => Effect.sync(() => void opened.push(input))),
              ),
            ),
          ),
        ]),
    }),
    Plugin.make,
  );
  return { opened, plugin };
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 300));

/**
 * given: the person is in an assistant session in "Work"
 * and: "Research" holds a document named "Pricing notes"
 */
const setup = async () => {
  const recorder = makeDialogRecorder();
  const harness = await Harness.createComposerTestApp({
    plugins: [
      ClientPlugin.make({ types: [Markdown.Document, Feed.Feed, AiContext.Binding] }),
      recorder.plugin(),
      CrossSpacePlugin(),
    ],
  });
  const client = harness.get(ClientCapabilities.Client);
  await Effect.runPromise(initializeIdentity(client));

  const work = await client.spaces.create();
  await work.waitUntilReady();
  const research = await client.spaces.create();
  await research.waitUntilReady();
  const notes = research.db.add(Markdown.make({ name: 'Pricing notes', content: 'Discount at most 10%.' }));
  await research.db.flush();

  // The session's context, kept as Assistant keeps a chat's: bindings written to the chat's feed in "Work".
  const feed = work.db.add(Feed.make());
  await work.db.flush();
  const runtime = await Effect.runPromise(
    Effect.context<Database.Service>().pipe(Effect.provide(Database.layer(work.db))),
  );
  const binder = new AiContext.Binder({ feed, runtime });
  await binder.open();

  const command = harness
    .getAll(AssistantCapabilities.SlashCommands)
    .flat()
    .find((candidate) => candidate.command === '/cross-space');
  expect(command).toBeDefined();

  const { invokePromise } = harness.get(Capabilities.OperationInvoker);
  const context = { db: work.db, invoke: invokePromise, binder } as unknown as SlashCommand.SlashCommandContext;
  const contextLabels = () => binder.getObjects().map((object) => Obj.getLabel(object));

  return { harness, recorder, command: command!, context, binder, notes, contextLabels, feed, runtime };
};

describe('PLUGIN.mdl F-1.4: adding a document from another space to an assistant session', () => {
  test('choosing "Pricing notes" from "/cross-space" adds it to the session\'s context, and it is removed as any context object is', async () => {
    const { harness, recorder, command, context, binder, notes, contextLabels, feed, runtime } = await setup();
    await using _ = harness;
    await using __ = binder;

    // when: the person sends "/cross-space Pricing"
    const sent = command.execute('Pricing', context);
    await settle();
    const [dialog] = recorder.opened;
    expect(dialog).toMatchObject({ subject: SEARCH_DIALOG, props: { query: 'Pricing' } });

    // and: chooses "Pricing notes" in the search, as the dialog does
    const { choiceId } = (dialog.props ?? {}) as { choiceId: string };
    const uri = Obj.getURI(notes);
    await harness.invoke(CrossSpaceOperation.Choose, { choiceId, result: { uri, label: 'Pricing notes' } });

    // then: the session shows that "Pricing notes" was added, and its context holds it
    expect(await sent).toEqual({ summary: 'Added Pricing notes to context.' });
    await settle();
    expect(contextLabels()).toEqual(['Pricing notes']);

    // and: it is still there when the session is read afresh, as the document from "Research"
    await using reread = new AiContext.Binder({ feed, runtime });
    await reread.open();
    await settle();
    expect(reread.getObjects().map((object) => Obj.getURI(object))).toEqual([uri]);

    // when: the person removes it from the context, as any context object is removed
    await binder.unbind({ objects: [Ref.fromURI(uri) as Ref.Ref<Obj.Unknown>] });
    await settle();

    // then: the context no longer holds it
    expect(contextLabels()).toEqual([]);
  });

  test('closing the search without choosing adds nothing', async () => {
    const { harness, recorder, command, context, binder, contextLabels } = await setup();
    await using _ = harness;
    await using __ = binder;

    const sent = command.execute('Pricing', context);
    await settle();
    const { choiceId } = (recorder.opened[0]?.props ?? {}) as { choiceId: string };

    // The dialog reports no choice when it closes.
    await harness.invoke(CrossSpaceOperation.Choose, { choiceId });

    expect(await sent).toEqual({});
    await settle();
    expect(contextLabels()).toEqual([]);
  });
});
