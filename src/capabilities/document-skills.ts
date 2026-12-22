import * as Effect from 'effect/Effect';

import * as Capabilities from '@dxos/app-framework/Capabilities';
import * as Capability from '@dxos/app-framework/Capability';
import * as Skill from '@dxos/compute/Skill';
import { type Obj, type Ref } from '@dxos/echo';
import { log } from '@dxos/log';
import * as ClientCapabilities from '@dxos/plugin-client/ClientCapabilities';

import * as DocumentSkills from '../types/DocumentSkills.ts';

/**
 * A skill made from a document. Its instructions are a reference to the document's own text, by an address that names
 * the document's space, so it resolves from a session in any space and is never a copy (PLUGIN.mdl F-3.1). The
 * reference is made by Composer's graph, which resolves it: Composer's assistant reads it through its target, at once,
 * when a request starts, so the text is loaded before the skill is offered.
 */
export const makeSkill = (
  { key, name }: DocumentSkills.DocumentSkill,
  source: Ref.Ref<Obj.Unknown>,
): Skill.Skill =>
  Skill.make({
    key: key as never,
    name,
    description: `Follows the document "${name}".`,
    tools: [],
    agentCanEnable: true,
    instructions: { source: source as never, inputs: [] },
  });

/**
 * PLUGIN.mdl F-3.1: puts each document made a skill into Composer's registry, which every space's sessions offer
 * skills from. The registry lives in memory, so this runs at each startup, and again whenever the list changes,
 * including from another device, which adds or drops skills.
 */
export default Capability.makeModule(
  Effect.fnUntraced(function* () {
    const client = yield* Capability.get(ClientCapabilities.Client);
    const atomRegistry = yield* Capability.get(Capabilities.AtomRegistry);
    const atom = yield* Capability.get(DocumentSkills.SettingsAtom);

    // Each skill in the registry, by its key, so one dropped from the list leaves the registry too (PLUGIN.mdl F-3.7).
    const registered = new Map<string, Skill.Skill>();
    const pending = new Set<string>();
    const watched = new Set<string>();

    // PLUGIN.mdl F-3.5 (D-25): a skill is offered only while its document's space is open on this device. Composer's
    // assistant fails a whole request when a skill's instructions cannot be read, so a skill whose space is closed is
    // taken out of the registry, and a session that has it on carries on without it.
    const spaceOf = (address: string) => {
      const spaceId = address.match(/^echo:\/\/([^/]+)\//)?.[1];
      return client.spaces.get().find((space) => space.id === spaceId);
    };
    const watch = (address: string) => {
      const space = spaceOf(address);
      if (space && !watched.has(space.id)) {
        watched.add(space.id);
        // A zen-observable, whose types this package does not install.
        (space.state as unknown as { subscribe: (next: () => void) => unknown }).subscribe(
          () => void register(atomRegistry.get(atom)),
        );
      }
    };

    const register = async (settings: DocumentSkills.Settings) => {
      const listed = DocumentSkills.skillsOf(settings);
      listed.forEach(({ instructions }) => watch(instructions));
      const offered = listed.filter(({ instructions }) => spaceOf(instructions)?.isOpen === true);
      const keys = new Set(offered.map(({ key }) => key));
      for (const [key, skill] of registered) {
        if (!keys.has(key)) {
          client.graph.registry.remove(skill.id);
          registered.delete(key);
        }
      }
      const fresh = offered.filter(({ key }) => !registered.has(key) && !pending.has(key));
      fresh.forEach(({ key }) => pending.add(key));
      await Promise.all(
        fresh.map(async (entry) => {
          const source = client.graph.makeRef<Obj.Unknown>(entry.instructions as never);
          const loaded = await source.tryLoad().catch((error: unknown) => {
            log.warn('the text of a document made a skill did not load', { key: entry.key, error });
            return undefined;
          });
          pending.delete(entry.key);
          // Dropped from the list, or its space closed, while its text loaded.
          const stillOffered = DocumentSkills.skillsOf(atomRegistry.get(atom)).some(({ key }) => key === entry.key);
          if (!loaded || !stillOffered || spaceOf(entry.instructions)?.isOpen !== true) {
            return;
          }
          const skill = makeSkill(entry, source);
          registered.set(entry.key, skill);
          client.graph.registry.add([skill]);
        }),
      );
    };

    void register(atomRegistry.get(atom));
    atomRegistry.subscribe(atom, (settings) => void register(settings));
    return [];
  }),
);
