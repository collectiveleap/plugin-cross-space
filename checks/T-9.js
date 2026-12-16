//
// T-9: Open a document from another space in its own space, from a link placed in a document.
//

export default async ({ freshSpaces, createDocument, enter, openInTree, placed, until, token, steps }) => {
  const { step, result } = steps();
  const name = `Pricing notes ${token('T')}`;
  let research;

  await step(`"${name}" from Research is placed as a link in "Q1 plan" in Work`, async () => {
    const spaces = await freshSpaces();
    research = spaces.research;
    const pricing = await createDocument(research, name, 'Notes.');
    await createDocument(spaces.work, 'Q1 plan', `Plan for Q1.\n\n[${name}](${pricing})\n`);
    await enter(spaces.work);
    await openInTree('Q1 plan');
    return true;
  });
  await step(`the person opens "${name}" from the link, and it opens in Research`, async () => {
    const link = await until(() => placed(name));
    if (!link) {
      throw new Error(`No link named "${name}" on screen.`);
    }
    link.click();
    const card = await until(() =>
      [...document.querySelectorAll('[role=dialog]')].find((dialog) => dialog.querySelector('h3')?.textContent.trim() === name),
    );
    if (!card) {
      throw new Error(`Clicking the link showed no card for "${name}".`);
    }
    const actions = card.querySelector('[aria-label=Actions]');
    actions.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
    actions.click();
    const open = await until(() => [...document.querySelectorAll('[role=menuitem]')].find((item) => item.textContent.trim() === 'Open'));
    if (!open) {
      throw new Error('The card\'s Actions menu offers no "Open".');
    }
    open.click();
    const opened = await until(() => location.pathname.includes(`/w/${research.id}/object/`) && document.title.startsWith(name));
    const selected = document.querySelector('[role=tab][aria-selected=true]')?.textContent.trim();
    return opened && `the document opened is Research's; the space selected in the rail is "${selected}"`;
  });
  await step(`the person can edit "${name}" there`, async () =>
    until(() =>
      [...document.querySelectorAll('.cm-content')].some(
        (content) => content.textContent.includes('Notes.') && content.getAttribute('contenteditable') === 'true',
      ),
    ),
  );

  return result();
};
