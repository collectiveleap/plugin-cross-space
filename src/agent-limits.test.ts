import { describe, expect, test } from 'vitest';

import * as Skill from '@dxos/compute/Skill';

import { CrossSpaceSkill } from './capabilities/skill-definition.ts';
import * as CrossSpaceOperation from './types/CrossSpaceOperation.ts';

// The skill as a chat that includes a document from another space gets it.
const skill = CrossSpaceSkill.make();
const instructions = skill.instructions.source.target?.content ?? '';

describe('PLUGIN.mdl T-8: An agent cannot reach a document from another space outside its session', () => {
  test('the only tool the plugin gives an agent reads a document by the address its session lists', () => {
    // given: an assistant session in "Work" includes neither "Pricing notes" nor a document with it placed in it
    // when: the assistant looks for "Pricing notes"
    // then: it has no tool that finds a document in another space by its name, so it cannot read "Pricing notes"
    expect(skill.tools).toEqual(Skill.toolDefinitions({ operations: [CrossSpaceOperation.ReadDocument] }));
  });
});

describe('PLUGIN.mdl T-13: An agent cannot change a document from another space', () => {
  test('the assistant is told that a document from another space is read-only from this space', () => {
    // given: "Pricing notes" from "Research" was added to an assistant session in "Work"
    // when: the assistant tries to change "Pricing notes"
    // then: its instructions tell it the document is read-only from this space, to leave it as it is, and to say so
    expect(instructions).toContain('A document from another space is read-only from this space.');
    expect(instructions).toContain('leave it\nas it is and say that it is read-only from this space');
  });

  test('the plugin gives an agent no tool that changes a document', () => {
    expect(skill.tools).toHaveLength(1);
  });
});
