//
// T-11: The person is no longer a member of the document's space.
// The person leaves "Research" by deleting the test space, the one way Composer offers; the next check creates it again.
// An assistant reading the reference is not told it is unavailable (D-18), so only the person's view is checked.
//

export default async ({ RESEARCH, freshSpaces, createDocument, enter, openInTree, until, wait, token, steps }) => {
  const { step, result } = steps();
  const name = `Pricing notes ${token('T')}`;
  let work;

  const linkLabel = () => {
    const link = [...document.querySelectorAll('dx-anchor')].find((anchor) => anchor.textContent.trim() === name);
    return link ? getComputedStyle(link, '::after').content : '';
  };

  await step(`"${name}" from Research is referenced in "Q1 plan" in Work, and the person sees it there`, async () => {
    const spaces = await freshSpaces();
    work = spaces.work;
    const pricing = await createDocument(spaces.research, name, 'Notes.');
    await createDocument(work, 'Q1 plan', `Plan for Q1.\n\n[${name}](${pricing})\n`);
    await createDocument(work, 'Elsewhere', 'Somewhere else.\n');
    await enter(work);
    await openInTree('Q1 plan');
    return until(() => linkLabel().includes(RESEARCH) && linkLabel());
  });
  await step('the person leaves Research', async () => {
    const research = globalThis.__DXOS__.client.spaces.get().find((space) => space.properties?.name === RESEARCH);
    await globalThis.composer.invoke('dxn:org.dxos.operation.space.delete', { spaceId: research.id });
    return until(() => !globalThis.__DXOS__.client.spaces.get().some((space) => space.id === research.id) && 'deleted');
  });
  await step(`reading "Q1 plan" again, "${name}" shows as unavailable and still names Research`, async () => {
    await openInTree('Elsewhere');
    await wait(1000);
    await openInTree('Q1 plan');
    return until(() => {
      const label = linkLabel();
      return label.includes(RESEARCH) && label.includes('unavailable') && label;
    });
  });

  return result();
};
