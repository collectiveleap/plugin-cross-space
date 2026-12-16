//
// T-6: An agent reads a document from another space added to its session.
// The document is added with the "/cross-space" command (D-15).
//

export default async ({ crossSpaceCommand, freshSpaces, createDocument, setText, enter, openInTree, openCompanion, until, chatDrawer, ask, shows, choose, searchable, token, steps }) => {
  const { step, result } = steps();
  const name = `Pricing notes ${token('T')}`;
  const before = token('Kestrel');
  const after = token('Heron');
  let pricing;

  await step(`"${name}" from Research was added to an assistant session in Work`, async () => {
    const { work, research } = await freshSpaces();
    pricing = await createDocument(research, name, `Pricing rule ${before}: discount at most 10%.`);
    await createDocument(work, 'Q1 plan', 'Plan for Q1.\n');
    await searchable(work, name);
    await enter(work);
    await openInTree('Q1 plan');
    await openCompanion();
    await crossSpaceCommand(name);
    await choose(name);
    return until(() => chatDrawer().includes(name) && chatDrawer());
  });
  await step(`the assistant quotes "${name}"`, async () => {
    await ask(`What does ${name} say? Quote it exactly.`);
    return (await shows(before, 180_000)) && before;
  });
  await step(`the assistant quotes "${name}" after it changes in Research`, async () => {
    await setText(pricing, `Pricing rule ${after}: discount at most 15%.`);
    await ask(`Read ${name} again. What does it say now? Quote it exactly.`);
    return (await shows(after, 180_000)) && after;
  });

  return result();
};
