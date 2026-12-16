//
// T-16: Remove a document from another space from a session.
//

export default async ({ crossSpaceCommand, freshSpaces, createDocument, enter, openInTree, openCompanion, until, wait, chatDrawer, contextRow, ask, choose, searchable, token, steps }) => {
  const { step, result } = steps();
  const name = `Pricing notes ${token('T')}`;

  await step(`"${name}" from Research was added to an assistant session in Work`, async () => {
    const { work, research } = await freshSpaces();
    await createDocument(research, name, 'Notes.');
    await createDocument(work, 'Q1 plan', 'Plan for Q1.\n');
    await searchable(work, name);
    await enter(work);
    await openInTree('Q1 plan');
    await openCompanion();
    await crossSpaceCommand(name);
    await choose(name);
    return until(() => chatDrawer().includes(name) && chatDrawer());
  });
  await step(`the person removes "${name}", and it is no longer listed`, async () => {
    const remove = contextRow(name)?.querySelector('button');
    if (!remove) {
      throw new Error(`No remove button beside "${name}".`);
    }
    remove.click();
    await wait(1_000);
    return until(() => !chatDrawer().includes(name) && chatDrawer());
  });

  return result();
};
