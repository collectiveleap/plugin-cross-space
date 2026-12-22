//
// T-18: An agent follows the document's current text.
//

export default async ({ WORK, freshSpaces, makeTestSkill, createDocument, enter, openInTree, openCompanion, pickSkill, ask, setText, showsOnceMore, removeTestSkills, token, steps }) => {
  const { step, result } = steps();
  const name = `Route B session setup ${token('T')}`;
  const before = token('pong Kestrel');
  const after = token('pong Heron');
  let skill;

  try {
    await step(`an assistant session in Work has the skill made from "${name}" on`, async () => {
      const { work, research } = await freshSpaces();
      skill = await makeTestSkill(research, name, `When the user says "ping", reply exactly "${before}".`);
      await createDocument(work, 'Q1 plan', 'Plan for Q1.\n');
      await enter(work);
      await openInTree('Q1 plan');
      await openCompanion();
      await pickSkill(skill.slash);
      return showsOnceMore(before, () => ask('ping'));
    });
    await step(`someone changes "${name}" in Research, and the assistant's next reply follows the changed text`, async () => {
      await setText(skill.address, `When the user says "ping", reply exactly "${after}".`);
      return showsOnceMore(after, () => ask('ping'));
    });
  } finally {
    removeTestSkills('Route B session setup T');
  }

  return result();
};
