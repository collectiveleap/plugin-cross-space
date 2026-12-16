//
// T-7: An agent reads a document from another space placed in a document in its session.
// Met only in the document's companion chat (D-16).
//

export default async ({ freshSpaces, createDocument, setText, enter, openInTree, openCompanion, until, chatDrawer, ask, shows, token, steps }) => {
  const { step, result } = steps();
  const before = token('Kestrel');
  const after = token('Heron');
  let pricing;

  await step('"Q1 plan" in Work has "Pricing notes" from Research placed in it', async () => {
    const { work, research } = await freshSpaces();
    pricing = await createDocument(research, 'Pricing notes', `Pricing rule ${before}: discount at most 10%.`);
    await createDocument(work, 'Q1 plan', `Plan for Q1.\n\n[Pricing notes](${pricing})\n`);
    await enter(work);
    await openInTree('Q1 plan');
    return true;
  });
  await step('the companion chat of "Q1 plan" includes "Pricing notes" and the skill', async () => {
    await openCompanion();
    return until(() => {
      const text = chatDrawer();
      return text.includes('Pricing notes') && text.includes('Documents from other spaces') && text;
    });
  });
  await step('the assistant quotes "Pricing notes"', async () => {
    await ask('What does Pricing notes say? Quote it exactly.');
    return (await shows(before, 180_000)) && before;
  });
  await step('the assistant quotes "Pricing notes" after it changes in Research', async () => {
    await setText(pricing, `Pricing rule ${after}: discount at most 15%.`);
    await ask('Read Pricing notes again. What does it say now? Quote it exactly.');
    return (await shows(after, 180_000)) && after;
  });

  return result();
};
