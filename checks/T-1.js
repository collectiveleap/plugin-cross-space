//
// T-1: The search offers documents from every space.
// The search starts from the "/" menu's entries, not "@" (D-15).
//

export default async ({ freshSpaces, createDocument, enter, openInTree, openSlashMenu, searchable, chooseMenuEntry, searchFor, searchResults, searchDialog, until, token, steps }) => {
  const { step, result } = steps();
  const word = token('T');
  const notes = `Pricing notes ${word}`;
  const plan = `Pricing plan ${word}`;
  let work;
  let research;

  await step(`Research holds "${notes}", Work holds "${plan}", and the person is working in Work`, async () => {
    ({ work, research } = await freshSpaces());
    await createDocument(research, notes, 'Notes.');
    await createDocument(work, plan, 'Plan.');
    await createDocument(work, 'Q1 plan', 'Plan for Q1.\n');
    await enter(work);
    await openInTree('Q1 plan');
    return true;
  });
  await step('Composer\'s search has indexed both documents', async () => {
    await searchable(work, notes);
    await searchable(work, plan);
    return true;
  });
  await step('the person opens the search from the "/" menu and types the documents\' shared word', async () => {
    await openSlashMenu('Plan for Q1.');
    await chooseMenuEntry('Link to a document from another space');
    await searchFor(word);
    return until(() => searchResults().includes(notes) && searchResults().includes(plan) && searchResults().join(' | '));
  });
  await step(`"${plan}", from the current space, is listed before "${notes}"`, async () => {
    const results = searchResults();
    return results.indexOf(plan) < results.indexOf(notes) && results.join(' | ');
  });
  // Leave the dialog closed for the next check.
  searchDialog()?.querySelector('[aria-label=Close]')?.click();

  return result();
};
