//
// T-20: An agent switches the skill on.
//

export default async ({ freshSpaces, makeTestSkill, createDocument, enter, openInTree, openCompanion, ask, showsOnceMore, shows, removeTestSkills, token, steps }) => {
  const { step, result } = steps();
  const name = `Route B session setup ${token('T')}`;
  const reply = token('pong Kestrel');

  try {
    await step(`"${name}" in Research is a skill, and an assistant session in Work does not have it on`, async () => {
      const { work, research } = await freshSpaces();
      await makeTestSkill(research, name, `When the user says "ping", reply exactly "${reply}".`);
      await createDocument(work, 'Q1 plan', 'Plan for Q1.\n');
      await enter(work);
      await openInTree('Q1 plan');
      await openCompanion();
      return true;
    });
    await step(`the person asks the assistant to follow "${name}", and its reply follows it`, async () =>
      showsOnceMore(reply, () => ask(`Switch on the skill that follows the document "${name}", then do what it says for this message: ping`)),
    );
    await step('the assistant switched the skill on', async () => shows('Skills enabled in this turn', 5_000) && 'Skills enabled in this turn');
  } finally {
    removeTestSkills('Route B session setup T');
  }

  return result();
};
