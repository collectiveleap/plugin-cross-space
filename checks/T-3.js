//
// T-3: Place a document from another space as a link.
//

export default async ({ freshSpaces, createDocument, enter, openInTree, openSlashMenu, searchable, chooseMenuEntry, searchFor, choose, until, token, steps }) => {
  const { step, result } = steps();
  const name = `Pricing notes ${token('T')}`;
  const body = token('Kestrel');

  await step(`the person is writing "Q1 plan" in Work, and Research holds "${name}"`, async () => {
    const { work, research } = await freshSpaces();
    await createDocument(research, name, `Pricing rule ${body}.`);
    await createDocument(work, 'Q1 plan', 'Plan for Q1.\n');
    await searchable(work, name);
    await enter(work);
    await openInTree('Q1 plan');
    return true;
  });
  await step(`the person chooses "${name}" from the search, as a link`, async () => {
    await openSlashMenu('Plan for Q1.');
    await chooseMenuEntry('Link to a document from another space');
    await searchFor(name);
    await choose(name);
    return true;
  });
  await step(`a link named "${name}" is placed in "Q1 plan", and its content is not`, async () =>
    until(() => {
      const text = document.body.innerText;
      return text.includes(name) && !text.includes(body) && name;
    }),
  );

  return result();
};
