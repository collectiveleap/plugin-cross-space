import { describe, expect, test } from 'vitest';

import { rememberSpaces, spaceLabelRules } from './capabilities/space-labels.ts';

describe('PLUGIN.mdl T-12: Each place a document from another space appears shows its space', () => {
  // given: the spaces "Work" and "Research"
  const spaces = [
    { id: 'WORKSPACEID', name: 'Work' },
    { id: 'RESEARCHSPACEID', name: 'Research' },
  ];

  test('a document from "Research" placed in "Q1 plan" in "Work", as a link or as its content, shows "Research"', () => {
    // when: the person looks at "Q1 plan", in "Work"
    const rules = spaceLabelRules(spaces, 'WORKSPACEID');

    // then: a link to a document in "Research" names "Research"
    expect(rules['dx-anchor[eid^="echo://RESEARCHSPACEID/"]::after'].content).toBe('" · Research"');
    // and: content placed from "Research" names "Research"
    expect(rules['[data-widget-root^="cm-url-echo://RESEARCHSPACEID/"]::before'].content).toBe('"From Research"');
  });

  test('a document from the current space is not labelled', () => {
    const rules = spaceLabelRules(spaces, 'WORKSPACEID');

    expect(Object.keys(rules).some((selector) => selector.includes('WORKSPACEID'))).toBe(false);
  });
});

describe('PLUGIN.mdl T-11: The person is no longer a member of the document\'s space', () => {
  test('a reference to a document in "Research", after the person has left it, shows as unavailable and names "Research"', () => {
    const storage = new Map<string, string>();
    const local = { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => void storage.set(key, value) };

    // given: "Pricing notes" from "Research" is referenced in "Work", where the person has seen it
    rememberSpaces([{ id: 'WORKSPACEID', name: 'Work' }, { id: 'RESEARCHSPACEID', name: 'Research' }], local);
    // and: the person has left "Research"
    const departed = rememberSpaces([{ id: 'WORKSPACEID', name: 'Work' }], local);

    // when: the person reads the reference
    const rules = spaceLabelRules([{ id: 'WORKSPACEID', name: 'Work' }], 'WORKSPACEID', departed);

    // then: it shows as unavailable, and it still names "Research" as its space
    expect(rules['dx-anchor[eid^="echo://RESEARCHSPACEID/"]::after'].content).toBe('" · Research · unavailable"');
    expect(rules['[data-widget-root^="cm-url-echo://RESEARCHSPACEID/"]::before'].content).toBe(
      '"From Research · unavailable"',
    );
  });
});
