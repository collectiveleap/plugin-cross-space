import * as Schema from 'effect/Schema';
import type * as Atom from 'effect/reactivity/Atom';

import * as Capability from '@dxos/app-framework/Capability';

import config from '../../dx.config.ts';

/** A document the person made a skill (PLUGIN.mdl F-3.1). */
export const DocumentSkill = Schema.Struct({
  key: Schema.String.annotate({ description: "The skill's key in the registry." }),
  name: Schema.String.annotate({ description: "The skill's name, as the person confirmed it." }),
  document: Schema.String.annotate({ description: 'Address of the document (echo://<space>/<object>).' }),
  instructions: Schema.String.annotate({
    description: "Address of the document's text, which is the skill's instructions (echo://<space>/<object>).",
  }),
});

export type DocumentSkill = Schema.Schema.Type<typeof DocumentSkill>;

/**
 * The plugin's settings: the documents made skills. As every plugin's settings, they are kept in Composer's settings
 * space, so they follow the person to every device (PLUGIN.mdl D-24).
 */
export const Settings = Schema.Struct({
  skills: Schema.Array(DocumentSkill),
});

export type Settings = Schema.Schema.Type<typeof Settings>;

export const SETTINGS_PREFIX = config.plugin.key;

/**
 * The documents made skills, from the settings as they arrive. Composer's settings sync writes back whatever the
 * settings space holds, and once returned `{ skills: {} }` for an empty list, so anything but a list reads as none.
 */
export const skillsOf = (settings: unknown): readonly DocumentSkill[] => {
  const skills = (settings as { skills?: unknown } | undefined)?.skills;
  return Array.isArray(skills) ? skills.filter(Schema.is(DocumentSkill)) : [];
};

/** The settings atom, for the plugin's own modules. */
export const SettingsAtom = Capability.make<Atom.Writable<Settings>>()(`${config.plugin.key}.capability.settings`);

/** The registry key for a skill name: "Route B session setup" gives `user.skill.routeBSessionSetup`. */
export const keyFor = (name: string, taken: ReadonlySet<string> = new Set()): string => {
  const words = name.match(/[A-Za-z0-9]+/g) ?? [];
  const [first = 'document', ...rest] = words;
  let base = [first.toLowerCase(), ...rest.map((word) => word[0].toUpperCase() + word.slice(1))].join('');
  if (!/^[a-z]/.test(base)) {
    base = `document${base[0].toUpperCase()}${base.slice(1)}`;
  }
  let key = `user.skill.${base}`;
  for (let suffix = 2; taken.has(key); suffix++) {
    key = `user.skill.${base}${suffix}`;
  }
  return key;
};
