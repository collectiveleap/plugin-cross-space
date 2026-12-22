import * as Effect from 'effect/Effect';
import { describe, expect, test } from 'vitest';

import * as ActivationEvents from '@dxos/app-framework/ActivationEvents';
import * as Capabilities from '@dxos/app-framework/Capabilities';
import * as Capability from '@dxos/app-framework/Capability';
import * as Plugin from '@dxos/app-framework/Plugin';
import * as LayoutOperation from '@dxos/app-toolkit/LayoutOperation';
import type * as SlashCommand from '@dxos/assistant-toolkit/SlashCommand';
import * as Operation from '@dxos/compute/Operation';
import * as OperationHandlerSet from '@dxos/compute/OperationHandlerSet';
import * as AssistantCapabilities from '@dxos/plugin-assistant/AssistantCapabilities';
import * as MarkdownCapabilities from '@dxos/plugin-markdown/MarkdownCapabilities';
import * as MarkdownOperation from '@dxos/plugin-markdown/MarkdownOperation';
import * as Harness from '@dxos/plugin-testing/Harness';

import { SEARCH_DIALOG } from './constants.ts';
import CrossSpacePlugin, { meta } from './plugin.tsx';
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

describe('PLUGIN.mdl T-1, when: the person chooses the "/" command to reference a document from another space', () => {
  test('in a Markdown document, the "/" menu offers a link entry and a content entry, and each opens the search to place that way', async () => {
    const recorder = makeDialogRecorder();
    await using harness = await Harness.createComposerTestApp({ plugins: [recorder.plugin(), CrossSpacePlugin()] });

    const entries = harness
      .getAll(MarkdownCapabilities.MenuExtension)
      .filter((extension) => extension.group.id === meta.profile.key);
    expect(entries.map(({ label }) => label)).toEqual([
      'Link to a document from another space',
      'Content of a document from another space',
      // PLUGIN.mdl F-3.1 and F-3.7, tested in document-skill.test.ts.
      'Make this document a skill',
      'Stop using this document as a skill',
    ]);

    for (const entry of entries.slice(0, 2)) {
      await harness.invoke(entry.operation, { subject: 'editor', head: 7 });
    }
    expect(recorder.opened).toMatchObject([
      { subject: SEARCH_DIALOG, props: { placement: { subject: 'editor', head: 7, as: 'link' } } },
      { subject: SEARCH_DIALOG, props: { placement: { subject: 'editor', head: 7, as: 'content' } } },
    ]);
  });

  test('in an assistant session, the "/" command opens the search with what follows it', async () => {
    const recorder = makeDialogRecorder();
    await using harness = await Harness.createComposerTestApp({ plugins: [recorder.plugin(), CrossSpacePlugin()] });

    const command = harness
      .getAll(AssistantCapabilities.SlashCommands)
      .flat()
      .find((candidate) => candidate.command === '/cross-space');
    expect(command).toBeDefined();

    const { invokePromise } = harness.get(Capabilities.OperationInvoker);
    const binder = { bind: async () => {} };
    const context = {
      db: { spaceId: 'work-space' },
      invoke: invokePromise,
      binder,
    } as unknown as SlashCommand.SlashCommandContext;
    const sent = command!.execute('Pricing', context);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(recorder.opened).toMatchObject([
      { subject: SEARCH_DIALOG, props: { spaceId: 'work-space', query: 'Pricing' } },
    ]);

    // The command waits on the search; closing it with no choice ends the command.
    const { choiceId } = (recorder.opened[0].props ?? {}) as { choiceId: string };
    await harness.invoke(CrossSpaceOperation.Choose, { choiceId });
    expect(await sent).toEqual({});
  });

  test("the entry's input matches what Markdown's \"/\" menu passes", () => {
    const fields = (schema: { fields: Record<string, { ast: unknown }> }) =>
      Object.fromEntries(Object.entries(schema.fields).map(([name, field]) => [name, String(field.ast)]));
    expect(fields(CrossSpaceOperation.EditorCommandInput)).toEqual(fields(MarkdownOperation.EditorCommandInput));
  });
});
