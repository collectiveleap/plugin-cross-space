//
// T-14: Add a document from another space to an assistant session directly, with the "/cross-space" command.
//

export default async ({ crossSpaceCommand, freshSpaces, createDocument, enter, openInTree, openCompanion, until, chatDrawer, ask, choose, searchable, token, steps }) => {
  const { step, result } = steps();
  const name = `Pricing notes ${token('T')}`;

  await step(`the person is in an assistant session in Work, and Research holds "${name}"`, async () => {
    const { work, research } = await freshSpaces();
    await createDocument(research, name, 'Notes.');
    await createDocument(work, 'Q1 plan', 'Plan for Q1.\n');
    await searchable(work, name);
    await enter(work);
    await openInTree('Q1 plan');
    await openCompanion();
    return !chatDrawer().includes(name);
  });
  await step(`the person adds "${name}", and it is listed among what the session includes`, async () => {
    await crossSpaceCommand(name);
    await choose(name);
    return until(() => chatDrawer().includes(name) && chatDrawer());
  });

  return result();
};
