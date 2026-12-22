import { expect, type Page, test } from '@playwright/test';

const DEV_SERVER = 'http://localhost:3967';

// Each scenario of PLUGIN.mdl that the plugin builds, by the check in `checks/` that runs it.
const SCENARIOS: Record<string, string> = {
  'T-1': 'The search offers documents from every space',
  'T-2': 'Place a document from another space as its content',
  'T-3': 'Place a document from another space as a link',
  'T-4': 'A placed document shows its current content',
  'T-6': 'An agent reads a document from another space added to its session',
  'T-7': 'An agent reads a document from another space placed in a document in its session',
  'T-8': 'An agent cannot reach a document from another space outside its session',
  'T-9': 'Open a document from another space in its own space',
  'T-11': "The person is no longer a member of the document's space",
  'T-12': 'Each place a document from another space appears shows its space',
  'T-13': 'An agent cannot change a document from another space',
  'T-14': 'Add a document from another space to an assistant session directly',
  'T-15': 'An added document stays with the session',
  'T-16': 'Remove a document from another space from a session',
  'T-17': 'Make a document a skill',
  'T-18': "An agent follows the document's current text",
  'T-19': 'The skill stays on in a session',
  'T-20': 'An agent switches the skill on',
  'T-23': 'Stop using a document as a skill',
};

type Status = { done: boolean; waitingFor?: string; results: Record<string, { pass: boolean; steps?: unknown; error?: string }> };

/** Opens Composer with this plugin loaded from the dev server, and fails plainly when the browser has no identity. */
const openComposer = async (page: Page) => {
  await page.addInitScript((url) => {
    localStorage.setItem('org.dxos.plugin.registry', JSON.stringify({ devPluginUrl: `${url}/manifest.json`, devPluginEnabled: true }));
  }, DEV_SERVER);
  await page.goto('/');
  await page.waitForFunction(() => (globalThis as any).composer?.plugins && document.querySelector('main'), null, { timeout: 120_000 });
  const identity = await page.evaluate(() => !!(globalThis as any).__DXOS__?.client?.halo?.identity?.get());
  expect(identity, 'Composer shows its sign-in page: this browser has no identity').toBe(true);
  await page.waitForFunction(() => document.querySelector('[role=tab]'), null, { timeout: 60_000 });
};

/** Presses "/" at the end of the open document, for a check that waits on a key only the keyboard can give. */
const pressSlash = async (page: Page) => {
  const containing = await page.evaluate(() => (globalThis as any).__crossSpaceChecks.slashIn ?? 'Plan for Q1.');
  const line = page.locator('.cm-editor', { hasText: containing }).first().locator('.cm-line').last();
  await line.click();
  await page.keyboard.press('/');
  await page.evaluate(() => {
    (globalThis as any).__crossSpaceChecks.waitingFor = undefined;
  });
};

/** Starts the check `id` in the page and waits for it to finish, giving it the keystrokes it waits on. */
const runCheck = async (page: Page, id: string) => {
  await page.evaluate(async ({ url, id }) => {
    const runner = await import(/* @vite-ignore */ `${url}/checks/run.js?t=${Date.now()}`);
    runner.start(id);
  }, { url: DEV_SERVER, id });

  let status: Status | undefined;
  await expect
    .poll(
      async () => {
        status = await page.evaluate(() => (globalThis as any).__crossSpaceChecks as Status);
        if (status?.waitingFor === '/') {
          await pressSlash(page);
        }
        return status?.done;
      },
      { timeout: 9 * 60_000, intervals: [2_000] },
    )
    .toBe(true);
  return status!.results[id];
};

for (const [id, title] of Object.entries(SCENARIOS)) {
  test(`PLUGIN.mdl ${id}: ${title}`, async ({ page }) => {
    await openComposer(page);
    let result = await runCheck(page, id);
    // A check about Composer starting again asks for a reload, then carries on when run again.
    if ((result as { waitingFor?: string }).waitingFor === 'reload') {
      await page.reload();
      await openComposer(page);
      result = await runCheck(page, id);
    }
    expect(result, JSON.stringify(result, null, 2)).toMatchObject({ pass: true });
  });
}
