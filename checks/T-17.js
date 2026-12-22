//
// T-17: Make a document a skill.
//

export default async ({ WORK, testSpace, freshSpaces, createDocument, enter, openInTree, openCompanion, openSlashMenu, chooseMenuEntry, skillDialog, commandsOffered, removeTestSkills, until, token, steps }) => {
  const { step, result } = steps();
  const name = `Route B session setup ${token('T')}`;
  const slash = `/${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  try {
    await step(`Research holds "${name}", and the person is writing it`, async () => {
      const { work, research } = await freshSpaces();
      await createDocument(research, name, 'When the user says "ping", reply "pong".');
      await createDocument(work, 'Q1 plan', 'Plan for Q1.\n');
      await enter(research);
      await openInTree(name);
      return true;
    });
    await step('the "/" menu offers "Make this document a skill", and its dialog starts with the document\'s name', async () => {
      await openSlashMenu('When the user says');
      await chooseMenuEntry('Make this document a skill');
      const input = await until(() => skillDialog()?.querySelector('input'));
      return input?.value === name && `dialog name: ${input.value}`;
    });
    await step(`the person confirms the name "${name}"`, async () => {
      skillDialog().querySelector('[data-testid="crossSpace.skillDialog.confirm"]').click();
      return until(() => !skillDialog());
    });
    await step(`an assistant session in Work offers "${slash}" among its commands and skills`, async () => {
      await enter(await testSpace(WORK));
      await openInTree('Q1 plan');
      await openCompanion();
      const offered = await until(async () => {
        const all = await commandsOffered(slash);
        return all.find((entry) => entry.startsWith(slash)) ?? false;
      }, 30_000);
      return offered;
    });
  } finally {
    removeTestSkills('Route B session setup T');
  }

  return result();
};
