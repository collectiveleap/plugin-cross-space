import * as Effect from 'effect/Effect';

import * as Capabilities from '@dxos/app-framework/Capabilities';
import * as Capability from '@dxos/app-framework/Capability';
import * as Operation from '@dxos/compute/Operation';
import { Obj } from '@dxos/echo';
import { log } from '@dxos/log';

import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';
import * as DocumentSkills from '../types/DocumentSkills.ts';
import { documentInEditor } from './editor-document.ts';

/**
 * PLUGIN.mdl F-3.7: takes the document being written off the list of documents made skills. The registration module
 * then takes its skill out of Composer's registry, on this device and, through the settings space, on every other.
 */
const handler: Operation.WithHandler<typeof CrossSpaceOperation.RemoveSkill> = CrossSpaceOperation.RemoveSkill.pipe(
  Operation.withHandler(
    Effect.fnUntraced(function* ({ subject }) {
      const atomRegistry = yield* Capability.get(Capabilities.AtomRegistry);
      const atom = yield* Capability.get(DocumentSkills.SettingsAtom);
      const document = yield* documentInEditor(subject);
      if (!document) {
        log.warn('no document to stop using as a skill', { subject });
        return;
      }

      const address = Obj.getURI(document);
      const skills = DocumentSkills.skillsOf(atomRegistry.get(atom));
      if (skills.some((skill) => skill.document === address)) {
        atomRegistry.set(atom, {
          ...atomRegistry.get(atom),
          skills: skills.filter((skill) => skill.document !== address),
        });
      }
    }),
  ),
);

export default handler;
