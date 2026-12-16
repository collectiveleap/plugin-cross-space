import * as Effect from 'effect/Effect';

import * as Capability from '@dxos/app-framework/Capability';
import * as AppCapabilities from '@dxos/app-toolkit/AppCapabilities';
import * as Skill from '@dxos/compute/Skill';
import * as Template from '@dxos/compute/Template';

import { SKILL_KEY } from '../skill.ts';
import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';

const operations = [CrossSpaceOperation.ReadDocument];

// The tool's identifier as the agent's toolkit names it. Composer Preview's build has no `Operation.toolName`, so it is
// taken from the skill's own tool list.
const tools = Skill.toolDefinitions({ operations });
const [readTool] = tools;

/**
 * PLUGIN.mdl F-1.5: the skill that gives an agent the read tool for documents from other spaces, made as Assistant's
 * own chat-context skill is.
 */
export const CrossSpaceSkill: Skill.Definition = {
  key: SKILL_KEY,
  operations,
  make: () =>
    Skill.make({
      key: SKILL_KEY,
      name: 'Documents from other spaces',
      description: 'Read documents from another space.',
      tools,
      instructions: Template.make({
        source: `Some objects in this chat's context come from another space: their address, \`echo://<space>/<object>\`,
names a different space from this chat's. The Database skill's tools read only this chat's space, so they cannot read
these. Read one with the ${readTool} tool, passing its address exactly as
the context lists it. It returns the document's current name and text.

A document from another space is read-only from this space. Do not try to change it. When asked to change one, leave it
as it is and say that it is read-only from this space, and that the person can change it in its own space.`,
      }),
    }),
};

export default Capability.makeModule(
  Effect.fnUntraced(function* () {
    return Capability.contribute(AppCapabilities.SkillDefinition, CrossSpaceSkill);
  }),
);
