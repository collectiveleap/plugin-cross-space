import { describe, expect, test } from 'vitest';

import { spaceLabelRules } from './capabilities/space-labels.ts';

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
