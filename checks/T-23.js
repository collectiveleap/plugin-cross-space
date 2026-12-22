//
// T-23: Stop using a document as a skill.
// The document changes before the person stops, so a session still following it would reply with text it has not
// yet seen.
//

export default async ({ WORK, testSpace, freshSpaces, makeTestSkill, createDocument, enter, openInTree, openCompanion, pickSkill, commandsOffered, openSlashMenu, chooseMenuEntry, ask, setText, count, replyFinished, showsOnceMore, removeTestSkills, until, token, steps }) => {
  const { step, result } = steps();
  const name = `Route B session setup ${token('T')}`;
  const reply = token('pong Kestrel');
  const unseen = token('pong Heron');
  let skill;

  try {
    await step(`an assistant session in Work has the skill made from "${name}" on`, async () => {
      const { work, research } = await freshSpaces();
      skill = await makeTestSkill(research, name, `When the user says "ping", reply exactly "${reply}".`);
      await createDocument(work, 'Q1 plan', 'Plan for Q1.\n');
      await enter(work);
      await openInTree('Q1 plan');
      await openCompanion();
      await pickSkill(skill.slash);
      return showsOnceMore(reply, () => ask('ping'));
    });
    await step(`the person chooses "Stop using this document as a skill" from the "/" menu in "${name}"`, async () => {
      await setText(skill.address, `When the user says "ping", reply exactly "${unseen}".`);
      await enter(await testSpace('Cross-space test: Research'));
      await openInTree(name);
      await openSlashMenu('When the user says');
      await chooseMenuEntry('Stop using this document as a skill');
      return true;
    });
    await step(`an assistant session in Work no longer offers "${name}"`, async () => {
      await enter(await testSpace(WORK));
      await openInTree('Q1 plan');
      await openCompanion();
      return until(async () => {
        // Every command and skill, so an empty list (not yet loaded) does not pass.
        const offered = await commandsOffered('/');
        return (
          offered.length > 0 &&
          !offered.some((entry) => entry.startsWith(skill.slash)) &&
          `${offered.length} offered, none "${skill.slash}"`
        );
      }, 30_000);
    });
    await step(`the session that had it on no longer follows "${name}"`, async () => {
      await ask('ping');
      await replyFinished();
      return count(unseen) === 0 && `no "${unseen}" in the reply`;
    });
  } finally {
    removeTestSkills('Route B session setup T');
  }

  return result();
};
