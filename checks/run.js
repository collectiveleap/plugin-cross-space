//
// Runs Brave checks by scenario id, in the person's Composer Preview page. A check that waits for the assistant
// takes minutes, so `start` returns at once and `status` reports progress:
//   const checks = await import(`http://localhost:3967/checks/run.js?t=${Date.now()}`);
//   checks.start('T-7');   // then, until `done` is true:
//   checks.status();
//

const at = (file) => new URL('./' + file + '?t=' + Date.now(), import.meta.url).href;

export const run = async (...ids) => {
  const lib = await import(/* @vite-ignore */ at('lib.js'));
  const state = globalThis.__crossSpaceChecks;
  for (const id of ids) {
    state.current = id;
    try {
      const check = await import(/* @vite-ignore */ at(`${id}.js`));
      state.results[id] = await check.default(lib);
    } catch (error) {
      state.results[id] = { pass: false, error: String(error?.stack ?? error).slice(0, 600) };
    }
  }
  state.current = undefined;
  state.done = true;
  return state.results;
};

export const start = (...ids) => {
  globalThis.__crossSpaceChecks = { ids, results: {}, progress: [], done: false };
  void run(...ids);
  return `started ${ids.join(', ')}`;
};

export const status = () => globalThis.__crossSpaceChecks;
