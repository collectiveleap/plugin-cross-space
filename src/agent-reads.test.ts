import * as Effect from 'effect/Effect';
import * as Exit from 'effect/Exit';
import { describe, expect, test } from 'vitest';

import * as ActivationEvents from '@dxos/app-framework/ActivationEvents';
import * as Capabilities from '@dxos/app-framework/Capabilities';
import * as Capability from '@dxos/app-framework/Capability';
import * as Plugin from '@dxos/app-framework/Plugin';
import * as LayoutOperation from '@dxos/app-toolkit/LayoutOperation';
import * as AiContext from '@dxos/assistant/AiContext';
import type * as Chat from '@dxos/assistant/Chat';
import type * as SlashCommand from '@dxos/assistant-toolkit/SlashCommand';
import * as Operation from '@dxos/compute/Operation';
import * as OperationHandlerSet from '@dxos/compute/OperationHandlerSet';
import { Database, Feed, Obj, type Ref } from '@dxos/echo';
import * as AssistantCapabilities from '@dxos/plugin-assistant/AssistantCapabilities';
import * as ClientCapabilities from '@dxos/plugin-client/ClientCapabilities';
import * as ClientPlugin from '@dxos/plugin-client/ClientPlugin';
import { initializeIdentity } from '@dxos/plugin-client/testing';
import * as Markdown from '@dxos/plugin-markdown/Markdown';
import * as Harness from '@dxos/plugin-testing/Harness';

import CrossSpacePlugin from './plugin.tsx';
import { SKILL_KEY } from './skill.ts';
import * as CrossSpaceOperation from './types/CrossSpaceOperation.ts';

const settle = () => new Promise((resolve) => setTimeout(resolve, 300));

/** Stands in for Composer's layout, which the headless app lacks: records each dialog request. */
const makeDialogRecorder = () => {
  const opened: Operation.Definition.Input<typeof LayoutOperation.UpdateDialog>[] = [];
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

/**
 * given: "Research" holds a document named "Pricing notes"
 * and: an assistant session in "Work", whose context is kept as Assistant keeps a chat's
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

  const runtime = await Effect.runPromise(
    Effect.context<Database.Service>().pipe(Effect.provide(Database.layer(work.db))),
  );
  const feed = work.db.add(Feed.make());
  await work.db.flush();
  const binder = new AiContext.Binder({ feed, runtime });
  await binder.open();

  // Skills a chat's context switches on, as their references name them.
  const skillsOn: string[] = [];
  const bind = binder.bind.bind(binder);
  binder.bind = async (props) => {
    skillsOn.push(...(props.skills ?? []).map((skill) => skill.uri));
    return bind(props);
  };

  /** Edits "Pricing notes" in "Research", as the person would. */
  const editNotes = async (content: string) => {
    const text = await Effect.runPromise(Database.load(notes.content).pipe(Effect.provide(Database.layer(research.db))));
    Obj.update(text, (text) => {
      text.content = content;
    });
    await research.db.flush();
  };

  /** The assistant reads a document with the plugin's read tool, as its agent calls it: through Composer's runner. */
  const assistantReads = async (document: string) => {
    await settle();
    return harness.runPromise(
      Operation.invoke(CrossSpaceOperation.ReadDocument, { document }).pipe(Effect.exit) as Effect.Effect<
        Exit.Exit<CrossSpaceOperation.ReadDocumentOutput, unknown>
      >,
    );
  };

  const isSkillOn = () => skillsOn.some((uri) => uri.includes(SKILL_KEY));

  return { harness, recorder, work, notes, binder, editNotes, assistantReads, isSkillOn };
};

describe('PLUGIN.mdl F-1.5: an agent reads a document from another space', () => {
  test('T-6: added to its session, the assistant reads the current content of "Pricing notes"', async () => {
    const { harness, recorder, work, notes, binder, editNotes, assistantReads, isSkillOn } = await setup();
    await using _ = harness;
    await using __ = binder;

    // given: "Pricing notes" from "Research" was added to an assistant session in "Work", by "/cross-space"
    const command = harness
      .getAll(AssistantCapabilities.SlashCommands)
      .flat()
      .find((candidate) => candidate.command === '/cross-space')!;
    const { invokePromise } = harness.get(Capabilities.OperationInvoker);
    const context = { db: work.db, invoke: invokePromise, binder } as unknown as SlashCommand.SlashCommandContext;
    const sent = command.execute('Pricing', context);
    await settle();
    const { choiceId } = (recorder.opened[0]?.props ?? {}) as { choiceId: string };
    await harness.invoke(CrossSpaceOperation.Choose, {
      choiceId,
      result: { uri: Obj.getURI(notes), label: 'Pricing notes' },
    });
    await sent;

    // when: the assistant reads "Pricing notes", with the tool adding it switched on
    expect(isSkillOn()).toBe(true);

    // then: the assistant can read the current content of "Pricing notes"
    expect(await assistantReads(Obj.getURI(notes))).toEqual(
      Exit.succeed({ name: 'Pricing notes', content: 'Discount at most 10%.' }),
    );
    await editNotes('Discount at most 15%.');
    expect(await assistantReads(Obj.getURI(notes))).toEqual(
      Exit.succeed({ name: 'Pricing notes', content: 'Discount at most 15%.' }),
    );
  });

  test('T-7: placed in the chat\'s document, the assistant reads the current content of "Pricing notes"', async () => {
    const { harness, work, notes, binder, editNotes, assistantReads, isSkillOn } = await setup();
    await using _ = harness;
    await using __ = binder;

    // given: "Q1 plan" in "Work" has "Pricing notes" from "Research" placed in it, as a link and as content
    const plan = work.db.add(
      Markdown.make({
        name: 'Q1 plan',
        content: `See [Pricing notes](${Obj.getURI(notes)}) for the numbers.\n![Pricing notes](${Obj.getURI(notes)})\n`,
      }),
    );
    await work.db.flush();

    // when: the person opens an assistant chat on "Q1 plan", which binds what each provider gives for its subject
    const contributions = await Effect.runPromise(
      Effect.all(
        harness
          .getAll(AssistantCapabilities.SubjectContext)
          .filter(({ appliesTo }) => appliesTo?.(plan) ?? true)
          .map(({ getBindings }) => getBindings({ subject: plan, chat: {} as Chat.Chat })),
      ).pipe(Effect.provide(Database.layer(work.db))) as Effect.Effect<AssistantCapabilities.SubjectBindings[]>,
    );
    await binder.bind({
      skills: contributions.flatMap(({ skills }) => skills ?? []),
      objects: [
        work.db.makeRef(Obj.getURI(plan)) as Ref.Ref<Obj.Unknown>,
        ...contributions.flatMap(({ objects }) => objects ?? []),
      ],
    });

    // then: "Pricing notes" is in the chat's context once, with the read tool switched on
    await settle();
    expect(binder.getObjects().map((object) => Obj.getLabel(object)).sort()).toEqual(['Pricing notes', 'Q1 plan']);
    expect(isSkillOn()).toBe(true);

    // and: the assistant can read the current content of "Pricing notes"
    expect(await assistantReads(Obj.getURI(notes))).toEqual(
      Exit.succeed({ name: 'Pricing notes', content: 'Discount at most 10%.' }),
    );
    await editNotes('Discount at most 15%.');
    expect(await assistantReads(Obj.getURI(notes))).toEqual(
      Exit.succeed({ name: 'Pricing notes', content: 'Discount at most 15%.' }),
    );
  });

  test('a chat opened on a document with nothing from another space placed in it gets nothing more', async () => {
    const { harness, work } = await setup();
    await using _ = harness;

    const plan = work.db.add(Markdown.make({ name: 'Q1 plan', content: 'Nothing placed here.' }));
    await work.db.flush();

    const contributions = await Effect.runPromise(
      Effect.all(
        harness
          .getAll(AssistantCapabilities.SubjectContext)
          .filter(({ appliesTo }) => appliesTo?.(plan) ?? true)
          .map(({ getBindings }) => getBindings({ subject: plan, chat: {} as Chat.Chat })),
      ).pipe(Effect.provide(Database.layer(work.db))) as Effect.Effect<AssistantCapabilities.SubjectBindings[]>,
    );
    expect(contributions.flatMap(({ objects }) => objects ?? [])).toEqual([]);
    expect(contributions.flatMap(({ skills }) => skills ?? [])).toEqual([]);
  });
});
