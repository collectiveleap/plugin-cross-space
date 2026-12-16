//
// T-2: Place a document from another space as its content.
//

export default async ({ freshSpaces, createDocument, enter, openInTree, openSlashMenu, searchable, chooseMenuEntry, searchFor, choose, shows, token, steps }) => {
  const { step, result } = steps();
  const name = `Pricing notes ${token('T')}`;
  const body = token('Kestrel');

  await step(`the person is writing "Q1 plan" in Work, and Research holds "${name}"`, async () => {
    const { work, research } = await freshSpaces();
    await createDocument(research, name, `Pricing rule ${body}: discount at most 10%.`);
    await createDocument(work, 'Q1 plan', 'Plan for Q1.\n');
    await searchable(work, name);
    await enter(work);
    await openInTree('Q1 plan');
    return true;
  });
  await step(`the person chooses "${name}" from the search, to show its content`, async () => {
    await openSlashMenu('Plan for Q1.');
    await chooseMenuEntry('Content of a document from another space');
    await searchFor(name);
    await choose(name);
    return true;
  });
  await step(`the content of "${name}" shows in "Q1 plan"`, async () => (await shows(body)) && body);

  return result();
};
