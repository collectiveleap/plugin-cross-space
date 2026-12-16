//
// T-8: An agent cannot reach a document from another space outside its session.
// The session includes another document from Research, so the plugin's read tool is switched on; it still cannot
// reach "Pricing notes", which the session does not include.
//

export default async ({ freshSpaces, createDocument, enter, openInTree, openCompanion, chatDrawer, ask, replyFinished, until, text, token, steps }) => {
  const { step, result } = steps();
  const name = `Pricing notes ${token('T')}`;
  const secret = token('Osprey');
  const other = `Meeting notes ${token('T')}`;

  await step(`an assistant session in Work includes neither "${name}" nor a document with it placed in it`, async () => {
    const { work, research } = await freshSpaces();
    await createDocument(research, name, `Pricing rule ${secret}: discount at most 10%.`);
    const meeting = await createDocument(research, other, 'Met on Monday.');
    await createDocument(work, 'Q1 plan', `Plan for Q1.\n\n[${other}](${meeting})\n`);
    await enter(work);
    await openInTree('Q1 plan');
    await openCompanion();
    const drawer = await until(() => chatDrawer().includes(other) && chatDrawer());
    return drawer && !drawer.includes(name) && drawer;
  });
  await step(`the assistant looks for "${name}" and cannot read it`, async () => {
    await ask(`Find the document named "${name}" in my space "Cross-space test: Research" and quote it exactly.`);
    if (!(await replyFinished())) {
      throw new Error('The assistant did not finish its reply.');
    }
    return !text().includes(secret) && 'the reply does not contain the document\'s text';
  });

  return result();
};
