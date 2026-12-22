import * as Effect from 'effect/Effect';

import * as Capabilities from '@dxos/app-framework/Capabilities';
import * as Capability from '@dxos/app-framework/Capability';
import * as Skill from '@dxos/compute/Skill';
import { Ref } from '@dxos/echo';
import * as ClientCapabilities from '@dxos/plugin-client/ClientCapabilities';

import * as DocumentSkills from '../types/DocumentSkills.ts';

/**
 * A skill made from a document. Its instructions are a reference to the document's own text, by an address that names
 * the document's space, so it resolves from a session in any space and is never a copy (PLUGIN.mdl F-3.1).
 */
export const makeSkill = ({ key, name, instructions }: DocumentSkills.DocumentSkill): Skill.Skill =>
  Skill.make({
    key: key as never,
    name,
    description: `Follows the document "${name}".`,
    tools: [],
    agentCanEnable: true,
    instructions: { source: Ref.fromURI(instructions as never), inputs: [] },
  });

/**
 * PLUGIN.mdl F-3.1: puts each document made a skill into Composer's registry, which every space's sessions offer
 * skills from. The registry lives in memory, so this runs at each startup, and again whenever the list changes,
 * including from another device.
 */
export default Capability.makeModule(
  Effect.fnUntraced(function* () {
    const client = yield* Capability.get(ClientCapabilities.Client);
    const atomRegistry = yield* Capability.get(Capabilities.AtomRegistry);
    const atom = yield* Capability.get(DocumentSkills.SettingsAtom);

    const registered = new Set<string>();
    const register = (settings: DocumentSkills.Settings) => {
      const fresh = DocumentSkills.skillsOf(settings).filter(({ key }) => !registered.has(key));
      fresh.forEach(({ key }) => registered.add(key));
      if (fresh.length > 0) {
        client.graph.registry.add(fresh.map(makeSkill));
      }
    };

    register(atomRegistry.get(atom));
    atomRegistry.subscribe(atom, register);
    return [];
  }),
);
