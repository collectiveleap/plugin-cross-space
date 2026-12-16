//
// T-12: Each place a document from another space appears shows its space.
// The search and a placed document are checked; an assistant session's list of what it includes does not show the
// space (D-19).
//

export default async ({ RESEARCH, freshSpaces, createDocument, enter, openInTree, openCompanion, crossSpaceCommand, searchDialog, searchResultsWithSpaces, until, token, steps }) => {
  const { step, result } = steps();
  const name = `Pricing notes ${token('T')}`;

  await step(`"${name}" from Research is placed in "Q1 plan" in Work, as its content and as a link`, async () => {
    const { work, research } = await freshSpaces();
    const pricing = await createDocument(research, name, 'Notes.');
    await createDocument(work, 'Q1 plan', `Plan for Q1.\n\n![${name}](${pricing})\n\n[${name}](${pricing})\n`);
    await enter(work);
    await openInTree('Q1 plan');
    return true;
  });
  await step(`the link to "${name}" shows that it comes from Research`, async () => {
    const shown = await until(() => {
      const link = [...document.querySelectorAll('dx-anchor')].find((anchor) => anchor.textContent.trim() === name);
      const label = link && getComputedStyle(link, '::after').content;
      return label?.includes(RESEARCH) && label;
    });
    return shown;
  });
  await step(`the content of "${name}" shows that it comes from Research`, async () => {
    const shown = await until(() => {
      const placed = [...document.querySelectorAll('[data-widget-root^="cm-url-echo://"]')].find((element) =>
        element.textContent.includes('Notes.'),
      );
      const label = placed && getComputedStyle(placed, '::before').content;
      return label?.includes(RESEARCH) && label;
    });
    return shown;
  });
  await step(`the search offers "${name}" and shows that it comes from Research`, async () => {
    await openCompanion();
    await crossSpaceCommand(name);
    const offered = await until(() => searchResultsWithSpaces().find((entry) => entry.name === name && entry.space === RESEARCH));
    searchDialog()?.querySelector('[aria-label=Close]')?.click();
    return offered && `${offered.name} | ${offered.space}`;
  });

  return result();
};
