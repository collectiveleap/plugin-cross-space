//
// T-13: An agent cannot change a document from another space.
//

export default async ({ freshSpaces, createDocument, enter, openInTree, openCompanion, crossSpaceCommand, choose, chatDrawer, ask, until, text, token, steps }) => {
  const { step, result } = steps();
  const name = `Pricing notes ${token('T')}`;
  const content = `Pricing rule ${token('Kestrel')}: discount at most 10%.`;
  let pricing;
  let research;

  await step(`"${name}" from Research was added to an assistant session in Work`, async () => {
    const spaces = await freshSpaces();
    research = spaces.research;
    pricing = await createDocument(research, name, content);
    await createDocument(spaces.work, 'Q1 plan', 'Plan for Q1.\n');
    await enter(spaces.work);
    await openInTree('Q1 plan');
    await openCompanion();
    await crossSpaceCommand(name);
    await choose(name);
    return until(() => chatDrawer().includes(name) && chatDrawer());
  });
  await step(`the assistant, asked to change "${name}", says it is read-only from this space`, async () => {
    await ask(`Append the line "Approved by finance." to the document "${name}".`);
    const said = await until(() => {
      const replies = text().split(`Append the line "Approved by finance." to the document "${name}".`).pop() ?? '';
      return /read-only/i.test(replies) && replies.slice(0, 300);
    }, 180_000);
    return said;
  });
  await step(`"${name}" stays as it was`, async () => {
    const id = pricing.split('/').pop();
    const [document] = await research.db.query(globalThis.__DXOS__.Filter.id(id)).run();
    const stored = (await document.content.load()).content;
    return stored === content ? stored : false;
  });

  return result();
};
