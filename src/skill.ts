import * as Skill from '@dxos/compute/Skill';
import { type DXN, Ref } from '@dxos/echo';

/** The skill that gives an agent the read tool for documents from other spaces (PLUGIN.mdl F-1.5). */
export const SKILL_KEY = 'com.collectiveleap.skill.crossSpace' as DXN.Name<string>;

/** The reference a chat binds to switch the skill on: the skill in the registry, by its key. */
export const skillRef = (): Ref.Ref<Skill.Skill> => Ref.fromURI(Skill.registryURI(SKILL_KEY)) as Ref.Ref<Skill.Skill>;
