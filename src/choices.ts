import type * as CrossSpaceOperation from './types/CrossSpaceOperation.ts';

export type Chosen = { uri: string; label: string } | undefined;

// Commands waiting on the search, by id. The command and the dialog run in the same page, so this module is shared.
const waiting = new Map<string, (chosen: Chosen) => void>();

/** Starts waiting for the person's choice in the search: the id goes to the dialog, which reports back with it. */
export const awaitChoice = (): { choiceId: string; chosen: Promise<Chosen> } => {
  const choiceId = crypto.randomUUID();
  const chosen = new Promise<Chosen>((resolve) => waiting.set(choiceId, resolve));
  return { choiceId, chosen };
};

/** Ends the wait: the document chosen, or none when the search closed without a choice. Later reports are ignored. */
export const settleChoice = ({ choiceId, result }: CrossSpaceOperation.ChooseInput): void => {
  const resolve = waiting.get(choiceId);
  waiting.delete(choiceId);
  resolve?.(result);
};
