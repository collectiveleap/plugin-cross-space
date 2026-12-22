import * as Effect from 'effect/Effect';
import { describe, expect, test } from 'vitest';

import * as ActivationEvents from '@dxos/app-framework/ActivationEvents';
import * as Capabilities from '@dxos/app-framework/Capabilities';
import * as Capability from '@dxos/app-framework/Capability';
import * as Plugin from '@dxos/app-framework/Plugin';
import * as LayoutOperation from '@dxos/app-toolkit/LayoutOperation';
import * as Operation from '@dxos/compute/Operation';
import * as OperationHandlerSet from '@dxos/compute/OperationHandlerSet';
import type * as Skill from '@dxos/compute/Skill';
import { Filter, Obj } from '@dxos/echo';
import * as ClientCapabilities from '@dxos/plugin-client/ClientCapabilities';
import * as ClientPlugin from '@dxos/plugin-client/ClientPlugin';
import { initializeIdentity } from '@dxos/plugin-client/testing';
import * as Markdown from '@dxos/plugin-markdown/Markdown';
import * as MarkdownCapabilities from '@dxos/plugin-markdown/MarkdownCapabilities';
import * as Harness from '@dxos/plugin-testing/Harness';

import { SKILL_DIALOG } from './constants.ts';
import CrossSpacePlugin, { meta } from './plugin.tsx';
import * as CrossSpaceOperation from './types/CrossSpaceOperation.ts';
import * as DocumentSkills from './types/DocumentSkills.ts';

const EDITOR = 'route-b-editor';

type DialogInput = Operation.Definition.Input<typeof LayoutOperation.UpdateDialog>;

/**
 * Stands in for what the headless app lacks: Composer's layout, which records each dialog request, and Markdown's
 * registry of open editors, with one editor open on a document. Markdown names the document by its address
 * (`echo://<space>/<object>`), as Composer Preview shows.
 */
const makeStandIns = (documentId: () => string) => {
  const opened: DialogInput[] = [];
  const plugin = Plugin.define({ profile: { key: 'test.standIns', name: 'Stand-ins' } }).pipe(
    Plugin.addModule({
      id: 'standIns',
      activatesOn: ActivationEvents.Startup,
      provides: [Capabilities.OperationHandler, MarkdownCapabilities.EditorViews],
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
          Capability.contribute(MarkdownCapabilities.EditorViews, {
            register: () => {},
            unregister: () => {},
            get: (id: string) => (id === EDITOR ? { view: {} as never, documentId: documentId() } : undefined),
            getByDocumentId: () => undefined,
          }),
        ]),
    }),
    Plugin.make,
  );
  return { opened, plugin };
};

/**
 * given: the person is a member of the spaces "Work" and "Research", "Research" holds a document named "Route B
 * session setup", and the person is writing it.
 */
const setup = async () => {
  let documentId = '';
  const standIns = makeStandIns(() => documentId);
  const harness = await Harness.createComposerTestApp({
    plugins: [ClientPlugin.make({ types: [Markdown.Document] }), standIns.plugin(), CrossSpacePlugin()],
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
  const document = research.db.add(
    Markdown.make({ name: 'Route B session setup', content: 'When the user says "ping", reply "pong".' }),
  );
  await research.db.flush();
  documentId = Obj.getURI(document);
  const text = await document.content.load();

  return { harness, client, standIns, work, research, document, text };
};

describe('PLUGIN.mdl F-3.1: making a document a skill', () => {
  test('T-17, when: in a Markdown document, the "/" menu offers "Make this document a skill", which opens the naming dialog with the document\'s name', async () => {
    const { harness, standIns, document } = await setup();
    await using _ = harness;

    const entry = harness
      .getAll(MarkdownCapabilities.MenuExtension)
      .filter((extension) => extension.group.id === meta.profile.key)
      .find(({ label }) => label === 'Make this document a skill');
    expect(entry).toBeDefined();

    await harness.invoke(entry!.operation, { subject: EDITOR, head: 0 });
    expect(standIns.opened).toMatchObject([
      { subject: SKILL_DIALOG, props: { document: Obj.getURI(document), name: 'Route B session setup' } },
    ]);
  });

  test('T-17, then: the confirmed name is offered as a skill in every space, whose instructions are the document\'s own text', async () => {
    const { harness, client, research, document, text } = await setup();
    await using _ = harness;
    const textsBefore = (await research.db.query(Filter.everything()).run()).length;

    // when: the person confirms the name "Route B session setup" in the dialog
    await harness.invoke(CrossSpaceOperation.AddSkill, {
      document: Obj.getURI(document),
      name: 'Route B session setup',
    });

    // then: the skill is in Composer's registry, which every space's sessions offer skills from
    const skill = await Effect.runPromise(
      Effect.promise(async () => {
        for (let attempt = 0; attempt < 50; attempt++) {
          const found = client.graph.registry.getByURI('dxn:user.skill.routeBSessionSetup');
          if (found) {
            return found as Skill.Skill;
          }
          await new Promise((resolve) => setTimeout(resolve, 20));
        }
        return undefined;
      }),
    );
    expect(skill).toBeDefined();
    expect(skill).toMatchObject({ name: 'Route B session setup', agentCanEnable: true, tools: [] });

    // Its instructions are the document's own text, by an address that names the document's space, and no copy is made.
    expect(skill!.instructions.source.uri).toBe(Obj.getURI(text));
    // Composer's assistant reads the instructions through the reference's target, at once, when a request starts.
    expect((skill!.instructions.source.target as { content?: string } | undefined)?.content).toBe(
      'When the user says "ping", reply "pong".',
    );
    expect(Obj.getURI(text)).toMatch(new RegExp(`^echo://${research.id}/`));
    expect((await research.db.query(Filter.everything()).run()).length).toBe(textsBefore);
  });
});

describe('PLUGIN.mdl D-24: the list of documents made skills, as the settings space returns it', () => {
  test('a list that comes back as anything but a list reads as no documents', () => {
    const skill = { key: 'user.skill.a', name: 'A', document: 'echo://s/a', instructions: 'echo://s/t' };
    expect(DocumentSkills.skillsOf({ skills: {} })).toEqual([]);
    expect(DocumentSkills.skillsOf(undefined)).toEqual([]);
    expect(DocumentSkills.skillsOf({ skills: [skill, { key: 'broken' }] })).toEqual([skill]);
  });

  test('a skill name gives a registry key, unique among those taken', () => {
    expect(DocumentSkills.keyFor('Route B session setup')).toBe('user.skill.routeBSessionSetup');
    expect(DocumentSkills.keyFor('Route B session setup', new Set(['user.skill.routeBSessionSetup']))).toBe(
      'user.skill.routeBSessionSetup2',
    );
    expect(DocumentSkills.keyFor('2027 plan')).toBe('user.skill.document2027Plan');
  });
});

/** The plugin's list of documents made skills, and a way to set it as Composer's settings sync does. */
const settingsOf = (harness: Awaited<ReturnType<typeof setup>>['harness']) => {
  const [atom] = harness.getAll(DocumentSkills.SettingsAtom);
  const atoms = harness.get(Capabilities.AtomRegistry);
  return {
    get: () => DocumentSkills.skillsOf(atoms.get(atom)),
    set: (skills: DocumentSkills.DocumentSkill[]) => atoms.set(atom, { skills }),
  };
};

const inRegistry = async (client: { graph: { registry: { getByURI: (uri: string) => unknown } } }, key: string) => {
  for (let attempt = 0; attempt < 50; attempt++) {
    if (client.graph.registry.getByURI(`dxn:${key}`)) {
      return true;
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return false;
};

describe('PLUGIN.mdl F-3.3: a skill stays offered after Composer starts again, and on every device', () => {
  test('T-19: a list of documents made skills, as Composer reads it at startup or from another device, puts each skill in the registry', async () => {
    const { harness, client, document, text } = await setup();
    await using _ = harness;
    const settings = settingsOf(harness);

    settings.set([
      {
        key: 'user.skill.routeBSessionSetup',
        name: 'Route B session setup',
        document: Obj.getURI(document),
        instructions: Obj.getURI(text),
      },
    ]);

    expect(await inRegistry(client, 'user.skill.routeBSessionSetup')).toBe(true);
  });
});

describe('PLUGIN.mdl F-3.7: stopping using a document as a skill', () => {
  test('T-23, when: in a Markdown document, the "/" menu offers "Stop using this document as a skill"', async () => {
    const { harness } = await setup();
    await using _ = harness;

    const labels = harness
      .getAll(MarkdownCapabilities.MenuExtension)
      .filter((extension) => extension.group.id === meta.profile.key)
      .map(({ label }) => label);
    expect(labels).toContain('Stop using this document as a skill');
  });

  test('T-23, then: the skill is no longer offered in any space, and leaves the list on every device', async () => {
    const { harness, client, document } = await setup();
    await using _ = harness;
    await harness.invoke(CrossSpaceOperation.AddSkill, { document: Obj.getURI(document), name: 'Route B session setup' });
    expect(await inRegistry(client, 'user.skill.routeBSessionSetup')).toBe(true);

    // when: the person chooses "Stop using this document as a skill" in "Route B session setup"
    const entry = harness
      .getAll(MarkdownCapabilities.MenuExtension)
      .find(({ label }) => label === 'Stop using this document as a skill');
    await harness.invoke(entry!.operation, { subject: EDITOR, head: 0 });

    expect(settingsOf(harness).get()).toEqual([]);
    expect(client.graph.registry.getByURI('dxn:user.skill.routeBSessionSetup')).toBeUndefined();
  });

  test('a skill another device stopped using leaves this device\'s registry', async () => {
    const { harness, client, document } = await setup();
    await using _ = harness;
    await harness.invoke(CrossSpaceOperation.AddSkill, { document: Obj.getURI(document), name: 'Route B session setup' });
    expect(await inRegistry(client, 'user.skill.routeBSessionSetup')).toBe(true);

    settingsOf(harness).set([]);

    expect(client.graph.registry.getByURI('dxn:user.skill.routeBSessionSetup')).toBeUndefined();
  });
});

describe('PLUGIN.mdl F-3.2: an agent follows the document\'s current text', () => {
  test('T-18: after the document changes, the skill\'s instructions read the changed text, from another space', async () => {
    const { harness, client, work, document, text } = await setup();
    await using _ = harness;
    await harness.invoke(CrossSpaceOperation.AddSkill, { document: Obj.getURI(document), name: 'Route B session setup' });
    expect(await inRegistry(client, 'user.skill.routeBSessionSetup')).toBe(true);
    const skill = client.graph.registry.getByURI('dxn:user.skill.routeBSessionSetup') as Skill.Skill;

    // when: someone changes "Route B session setup" in "Research"
    Obj.update(text, (mutable) => {
      (mutable as { content: string }).content = 'When the user says "ping", reply "pong v2".';
    });

    // then: the instructions, resolved as a session in "Work" resolves them, are the changed text
    const resolved = (await work.db.makeRef(skill.instructions.source.uri as never).load()) as unknown as { content: string };
    expect(resolved.content).toBe('When the user says "ping", reply "pong v2".');
  });
});

describe("PLUGIN.mdl F-3.5: the document's space is closed on this device", () => {
  test('T-21: while the space is closed the skill is not offered, so no session fails on it, and it returns when the space opens', async () => {
    const { harness, client, research, document } = await setup();
    await using _ = harness;
    await harness.invoke(CrossSpaceOperation.AddSkill, { document: Obj.getURI(document), name: 'Route B session setup' });
    expect(await inRegistry(client, 'user.skill.routeBSessionSetup')).toBe(true);

    await research.close();
    const gone = async () => {
      for (let attempt = 0; attempt < 100; attempt++) {
        if (!client.graph.registry.getByURI('dxn:user.skill.routeBSessionSetup')) {
          return true;
        }
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      return false;
    };
    expect(await gone()).toBe(true);

    await research.open();
    expect(await inRegistry(client, 'user.skill.routeBSessionSetup')).toBe(true);
  });
});
