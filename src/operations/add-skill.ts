import * as Effect from 'effect/Effect';

import * as Capabilities from '@dxos/app-framework/Capabilities';
import * as Capability from '@dxos/app-framework/Capability';
import * as Operation from '@dxos/compute/Operation';
import { Obj, type Ref } from '@dxos/echo';
import * as ClientCapabilities from '@dxos/plugin-client/ClientCapabilities';

import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';
import * as DocumentSkills from '../types/DocumentSkills.ts';

/**
 * PLUGIN.mdl F-3.1: adds the document to the list of documents made skills, which the plugin's settings keep. The
 * registration module then puts the skill into Composer's registry.
 */
const handler: Operation.WithHandler<typeof CrossSpaceOperation.AddSkill> = CrossSpaceOperation.AddSkill.pipe(
  Operation.withHandler(
    Effect.fnUntraced(function* ({ document: address, name }) {
      const client = yield* Capability.get(ClientCapabilities.Client);
      const atomRegistry = yield* Capability.get(Capabilities.AtomRegistry);
      const atom = yield* Capability.get(DocumentSkills.SettingsAtom);

      // A Markdown document's text is its `content`, as `@dxos/plugin-markdown` defines it.
      const document = (yield* Effect.promise(() => client.graph.makeRef(address as never).load())) as Obj.Unknown & {
        content: Ref.Ref<Obj.Unknown>;
      };
      const text = yield* Effect.promise(() => document.content.load());

      const skills = DocumentSkills.skillsOf(atomRegistry.get(atom));
      const existing = skills.find((skill) => skill.document === address);
      const key = existing?.key ?? DocumentSkills.keyFor(name, new Set(skills.map((skill) => skill.key)));
      if (!existing) {
        atomRegistry.set(atom, {
          ...atomRegistry.get(atom),
          skills: [...skills, { key, name, document: address, instructions: Obj.getURI(text) }],
        });
      }
      return { key };
    }),
  ),
);

export default handler;
