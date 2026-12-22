//
// T-19: The skill stays on in a session.
// Composer starting again is a reload of the page, which ends the check. The first run sets the session up and asks
// for a reload, with `waitingFor` set to "reload"; run T-19 again after the reload and it checks the session.
//

export default async ({ WORK, testSpace, freshSpaces, makeTestSkill, createDocument, enter, openInTree, openCompanion, pickSkill, commandsOffered, ask, showsOnceMore, count, removeTestSkills, kept, until, token, steps }) => {
  const { step, result } = steps();
  const state = kept('T-19');
  const saved = state.get();

  if (!saved) {
    const name = `Route B session setup ${token('T')}`;
    const reply = token('pong Kestrel');
    await step(`an assistant session in Work has the skill made from "${name}" on`, async () => {
      const { work, research } = await freshSpaces();
      const skill = await makeTestSkill(research, name, `When the user says "ping", reply exactly "${reply}".`);
      await createDocument(work, 'Q1 plan', 'Plan for Q1.\n');
      await enter(work);
      await openInTree('Q1 plan');
      await openCompanion();
      await pickSkill(skill.slash);
      const followed = await showsOnceMore(reply, () => ask('ping'));
      if (followed) {
        state.set({ name, reply, slash: skill.slash });
        globalThis.__crossSpaceChecks.waitingFor = 'reload';
      }
      return followed;
    });
    return { ...result(), pass: false, waitingFor: 'reload' };
  }

  try {
    await step(`after Composer starts again, sessions in Work still offer "${saved.slash}"`, async () => {
      await enter(await testSpace(WORK));
      await openInTree('Q1 plan');
      await openCompanion();
      return until(async () => (await commandsOffered(saved.slash)).find((entry) => entry.startsWith(saved.slash)) ?? false, 30_000);
    });
    await step(`the person returns to the session, and the assistant's next reply follows "${saved.name}"`, async () => {
      // The reply from before the restart shows first, so only a new reply counts.
      if (!(await until(() => count(saved.reply) > 0, 30_000))) {
        throw new Error('The session does not show its earlier reply.');
      }
      return showsOnceMore(saved.reply, () => ask('ping'));
    });
  } finally {
    state.clear();
    removeTestSkills('Route B session setup T');
  }

  return result();
};
