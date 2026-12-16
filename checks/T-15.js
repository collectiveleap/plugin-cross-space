//
// T-15: An added document stays with the session.
//

export default async ({ crossSpaceCommand, freshSpaces, createDocument, enter, openInTree, openCompanion, until, chatDrawer, ask, choose, searchable, token, steps }) => {
  const { step, result } = steps();
  const name = `Pricing notes ${token('T')}`;

  await step(`"${name}" from Research was added to the assistant session of "Q1 plan" in Work`, async () => {
    const { work, research } = await freshSpaces();
    await createDocument(research, name, 'Notes.');
    await createDocument(work, 'Q1 plan', 'Plan for Q1.\n');
    await createDocument(work, 'Elsewhere', 'Another document.\n');
    await searchable(work, name);
    await enter(work);
    await openInTree('Q1 plan');
    await openCompanion();
    await crossSpaceCommand(name);
    await choose(name);
    return until(() => chatDrawer().includes(name) && chatDrawer());
  });
  await step(`the person goes elsewhere and returns to the session, and "${name}" is still listed`, async () => {
    await openInTree('Elsewhere');
    await openInTree('Q1 plan');
    await openCompanion();
    return until(() => chatDrawer().includes(name) && chatDrawer());
  });

  return result();
};
