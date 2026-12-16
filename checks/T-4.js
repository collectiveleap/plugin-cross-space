//
// T-4: A placed document shows its current content.
//

export default async ({ freshSpaces, createDocument, setText, enter, openInTree, shows, token, steps }) => {
  const { step, result } = steps();
  const name = `Pricing notes ${token('T')}`;
  const before = token('Kestrel');
  const after = token('Heron');
  let pricing;

  await step(`"${name}" from Research is placed as its content in "Q1 plan" in Work`, async () => {
    const { work, research } = await freshSpaces();
    pricing = await createDocument(research, name, `Pricing rule ${before}.`);
    await createDocument(work, 'Q1 plan', `Plan for Q1.\n\n![${name}](${pricing})\n`);
    await enter(work);
    await openInTree('Q1 plan');
    return (await shows(before)) && before;
  });
  await step(`someone changes "${name}" in Research, and "Q1 plan" shows the change`, async () => {
    await setText(pricing, `Pricing rule ${after}.`);
    return (await shows(after)) && after;
  });

  return result();
};
