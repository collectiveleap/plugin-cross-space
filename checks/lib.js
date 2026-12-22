//
// Shared by the Brave checks. Each check runs in the person's Composer Preview page, where `dxos` and `composer`
// are globals, and only in the two test spaces below. Run one from the page with:
//   await (await import(`http://localhost:3967/checks/run.js?t=${Date.now()}`)).run('T-7')
//

export const WORK = 'Cross-space test: Work';
export const RESEARCH = 'Cross-space test: Research';

const OP = 'dxn:org.dxos.operation.';

/** The page's DXOS client. */
const client = () => globalThis.__DXOS__.client;

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Polls `fn` until it returns a truthy value, or returns undefined after `ms`. */
export const until = async (fn, ms = 20_000) => {
  const start = Date.now();
  while (Date.now() - start < ms) {
    const value = await fn();
    if (value) {
      return value;
    }
    await wait(250);
  }
  return undefined;
};

const spaceName = (space) => {
  try {
    return space.properties?.name;
  } catch {
    return undefined;
  }
};

/** The test space with this name, created if it does not exist. */
export const testSpace = async (name) => {
  const find = () => client().spaces.get().find((space) => spaceName(space) === name);
  if (!find()) {
    await globalThis.composer.invoke(`${OP}space.create`, { name });
  }
  const space = await until(find);
  await space.waitUntilReady();
  return space;
};

/** Both test spaces, emptied. */
export const freshSpaces = async () => {
  const work = await testSpace(WORK);
  const research = await testSpace(RESEARCH);
  for (const space of [work, research]) {
    if (!spaceName(space)?.startsWith('Cross-space test: ')) {
      throw new Error('Refusing to empty a space that is not a test space.');
    }
    await globalThis.composer.invoke(`${OP}space.removeAllObjects`, {}, { spaceId: space.id });
  }
  return { work, research };
};

/** Creates a Markdown document and returns its address. */
export const createDocument = async (space, name, content) => {
  const { id } = await globalThis.composer.invoke(`${OP}markdown.create`, { name, content }, { spaceId: space.id });
  return id.startsWith('echo://') ? id : `echo://${space.id}/${id}`;
};

/** Replaces a Markdown document's text. */
export const setText = async (address, content) => {
  const [spaceId, id] = address.replace('echo://', '').split('/');
  const space = client().spaces.get(spaceId);
  const [object] = await space.db.query(globalThis.__DXOS__.Filter.id(id)).run();
  const text = await object.content.load();
  globalThis.__DXOS__.Obj.update(text, (mutable) => {
    mutable.content = content;
  });
};

/** Switches to a space by clicking it in the space rail, as a person would. */
export const enter = async (space) => {
  const tab = await until(() =>
    [...document.querySelectorAll('[role=tab]')].find((element) => element.textContent.trim() === spaceName(space)),
  );
  if (!tab) {
    throw new Error(`No "${spaceName(space)}" in the space rail.`);
  }
  tab.click();
  if (!(await until(() => location.pathname.startsWith(`/w/${space.id}`)))) {
    throw new Error(`Composer did not switch to "${spaceName(space)}".`);
  }
};

/** Opens a document by clicking its name in the navigation tree, as a person would. */
export const openInTree = async (name) => {
  const find = () =>
    [...document.querySelectorAll('[role=treeitem]')].find((element) =>
      [...element.querySelectorAll('*')].some((child) => child.childElementCount === 0 && child.textContent.trim() === name),
    );
  // A document can sit in a collapsed group, such as "Collections"; a person opens the group to reach it.
  const item = await until(() => {
    const found = find();
    if (!found) {
      document
        .querySelectorAll('[role=treeitem][aria-expanded="false"] .dx-tree-branch-trigger')
        .forEach((trigger) => trigger.click());
    }
    return found;
  });
  if (!item) {
    throw new Error(`No "${name}" in the navigation tree.`);
  }
  item.click();
  if (!(await until(() => document.title.startsWith(name)))) {
    throw new Error(`"${name}" did not open.`);
  }
};

/** Opens the open document's companion chat, as its heading's companion button does. */
export const openCompanion = async () => {
  // Composer keeps the companion open from one document to the next, and opens the new document's own chat in it.
  if (location.pathname.includes('/companion/')) {
    return;
  }
  const toggle = () => document.querySelector('[data-testid="plankHeading.companion"]');
  // Just after a document opens, its heading is re-rendered and an early click can be lost; click until it opens.
  const opened = await until(async () => {
    toggle()?.click();
    await wait(1_500);
    return location.pathname.includes('/companion/');
  });
  if (!opened) {
    throw new Error('The companion chat did not open.');
  }
};

/** The page's visible text. */
export const text = () => document.body.innerText;

/** Waits until the page shows `expected`. */
export const shows = (expected, ms) => until(() => text().includes(expected), ms);

/** The element with this accessible name, as a person would find it. */
export const button = (label) =>
  [...document.querySelectorAll('button,[role=button],[role=menuitem],[role=option]')].find(
    (element) => element.getAttribute('aria-label') === label || element.textContent.trim() === label,
  );

/** Clicks the element with this accessible name once it appears. */
export const click = async (label) => {
  const element = await until(() => button(label));
  if (!element) {
    throw new Error(`No "${label}" to click.`);
  }
  element.click();
};

/** The chat's message box: the editor beside its Send button. */
const messageBox = () => {
  let container = document.querySelector('[data-testid="assistant.send"]');
  while (container && !container.querySelector('.cm-editor')) {
    container = container.parentElement;
  }
  return container?.querySelector('.cm-editor');
};

/** Types a message to the assistant in the open chat and sends it, as a person would. */
export const ask = async (message, { command = false } = {}) => {
  // A chat that has just opened can reset its message box, so a message counts as sent only once the chat shows it.
  // A command is not shown, so it counts as sent once the box is cleared.
  const shownBefore = text().split(message).length - 1;
  for (let attempt = 0; attempt < 3; attempt++) {
    const typed = await until(async () => {
      const content = messageBox()?.querySelector('.cm-content');
      if (!content) {
        return false;
      }
      content.focus();
      if (!content.textContent.includes(message)) {
        document.execCommand('insertText', false, message);
      }
      await wait(300);
      return content.textContent.includes(message) && content;
    });
    if (!typed) {
      throw new Error(`The chat message box did not take "${message}".`);
    }
    const sent = await until(async () => {
      const content = messageBox()?.querySelector('.cm-content');
      if (content && !content.textContent.includes(message)) {
        return command || text().split(message).length - 1 > shownBefore;
      }
      document.querySelector('[data-testid="assistant.send"]')?.click();
      await wait(1000);
      return false;
    }, 10_000);
    if (sent) {
      return;
    }
  }
  throw new Error(`"${message}" was typed but not sent.`);
};

/**
 * Sends "/cross-space <query>" in the open chat until the plugin's search opens. A chat that has just opened can
 * redraw its message box and drop what was typed, so the command is sent again when no search appears.
 */
export const crossSpaceCommand = async (query) => {
  for (let attempt = 0; attempt < 3; attempt++) {
    await ask(`/cross-space ${query}`, { command: true });
    if (await until(searchDialog, 8_000)) {
      return;
    }
  }
  throw new Error(`"/cross-space ${query}" opened no search after three tries.`);
};

/** Waits until the assistant has finished its reply: the chat shows "Generating" while it works. */
export const replyFinished = async (ms = 180_000) => {
  await until(() => text().includes('Generating'), 30_000);
  return until(() => !text().includes('Generating'), ms);
};

/** The chat's context drawer text, its context objects and its skills, opening the drawer as a person would. */
export const chatDrawer = () => {
  const toggle = document.querySelector('[data-testid="assistant.toggle-context"]');
  if (toggle && toggle.getAttribute('aria-pressed') !== 'true') {
    toggle.click();
  }
  return [...document.querySelectorAll('[role=region]')]
    .filter((region) => !region.getAttribute('aria-label'))
    .map((region) => region.textContent)
    .join('\n');
};

/** The Markdown editor whose text contains `containing`. */
const documentEditor = (containing) =>
  [...document.querySelectorAll('.cm-editor')].find((editor) =>
    editor.querySelector('.cm-content')?.textContent.includes(containing),
  );

/**
 * Asks whoever runs the check to press a real key, for a step Composer accepts only from the keyboard. The check's
 * status shows `waitingFor` until `pressed()` is called: Claude presses the key through Claude in Chrome; a person
 * running the check from the console presses it in the page.
 */
export const pressKey = async (key) => {
  const state = globalThis.__crossSpaceChecks;
  if (!state) {
    throw new Error('A check that needs a key press must be run with start().');
  }
  state.waitingFor = key;
  if (!(await until(() => !state.waitingFor, 120_000))) {
    throw new Error(`Nobody pressed "${key}".`);
  }
};

/** Tells a waiting check that its key was pressed. */
export const pressed = () => {
  const state = globalThis.__crossSpaceChecks;
  if (state) {
    state.waitingFor = undefined;
  }
};

/** Opens Markdown's "/" menu on a new line at the end of the open document whose text contains `containing`. */
export const openSlashMenu = async (containing) => {
  const editor = await until(() => documentEditor(containing));
  if (!editor) {
    throw new Error(`No open document containing "${containing}".`);
  }
  const content = editor.querySelector('.cm-content');
  const view = content.cmTile?.view ?? content.cmView?.view;
  const end = view.state.doc.length;
  view.dispatch({ changes: { from: end, insert: '\n' }, selection: { anchor: end + 1 } });
  view.focus();
  // Whoever presses the key finds the document by this text.
  if (globalThis.__crossSpaceChecks) {
    globalThis.__crossSpaceChecks.slashIn = containing;
  }
  await pressKey('/');
};

/** Chooses an entry in the open "/" menu, as a person would. */
export const chooseMenuEntry = async (label) => {
  const entry = await until(() => [...document.querySelectorAll('li')].find((element) => element.textContent.trim() === label));
  if (!entry) {
    throw new Error(`The menu offers no "${label}".`);
  }
  entry.click();
};

/** Waits until the plugin's search finds a newly created document; Composer indexes new documents after a delay. */
export const searchable = async (space, label) => {
  const found = await until(async () => {
    const { results } = await globalThis.composer.invoke('dxn:com.collectiveleap.operation.crossSpace.search', {
      query: label,
      spaceId: space.id,
    });
    return results.some((entry) => entry.label === label);
  }, 120_000);
  if (!found) {
    throw new Error(`The search did not find "${label}" within two minutes.`);
  }
};

/** The link or embedded document named `label` in the open document. */
export const placed = (label) =>
  [...document.querySelectorAll('dx-anchor')].find((anchor) => anchor.textContent.trim() === label);

/** Types into the plugin's search dialog, as a person would. */
export const searchFor = async (query) => {
  const input = await until(() => searchDialog()?.querySelector('input'));
  if (!input) {
    throw new Error('The search dialog did not open.');
  }
  input.focus();
  document.execCommand('insertText', false, query);
};

/** The plugin's search dialog, while it is open. */
export const searchDialog = () => document.querySelector('[data-testid="crossSpace.searchDialog"]');

/** The search dialog's results, in the order offered. */
const options = () => [...(searchDialog()?.querySelectorAll('[role=option]') ?? [])];

/** A result's document name and the name of the space it comes from, as the search shows them. */
const resultOf = (option) => {
  const [name, space] = [...option.querySelectorAll('span')].map((span) => span.textContent.trim());
  return { name, space };
};

/** The names of the documents the search offers, in order. */
export const searchResults = () => options().map((option) => resultOf(option).name);

/** The documents the search offers, each with the space it shows, in order. */
export const searchResultsWithSpaces = () => options().map(resultOf);

/** Chooses the document with this name in the open search dialog, as a person would. */
export const choose = async (label) => {
  const option = await until(() =>
    options().find((option) => resultOf(option).name === label),
  );
  if (!option) {
    throw new Error(`The search offers no "${label}"; it offers: ${searchResults().join(', ') || 'nothing'}.`);
  }
  option.click();
  await until(() => !searchDialog());
};

/** The row in the chat's context drawer that lists `name`. */
export const contextRow = (name) =>
  [...document.querySelectorAll('[role=region] [role=option], [role=region] li, [role=region] [role=listitem]')].find(
    (row) => row.textContent.trim().startsWith(name),
  );

/** A word unlikely to appear anywhere but where a check put it. */
export const token = (prefix) => `${prefix}${Math.floor(Math.random() * 1e6)}`;

/**
 * Records a check's steps in order. `step` runs one and records pass or fail with its evidence; after a failing
 * step the rest are skipped, since each builds on the one before.
 */
export const steps = () => {
  const recorded = [];
  if (globalThis.__crossSpaceChecks) {
    globalThis.__crossSpaceChecks.progress = recorded;
  }
  const step = async (name, run) => {
    if (recorded.some((entry) => !entry.pass)) {
      recorded.push({ step: name, pass: false, evidence: 'skipped' });
      return undefined;
    }
    try {
      const evidence = await run();
      recorded.push({ step: name, pass: !!evidence, evidence: typeof evidence === 'string' ? evidence.slice(0, 300) : evidence });
      return evidence;
    } catch (error) {
      recorded.push({ step: name, pass: false, evidence: String(error).slice(0, 300) });
      return undefined;
    }
  };
  const result = () => ({ pass: recorded.every((entry) => entry.pass), steps: recorded });
  return { step, result };
};

/**
 * The commands and skills the open chat offers for what a person types after "/", as its message box lists them
 * ("/ for skills"). The typed text is cleared afterwards.
 */
export const commandsOffered = async (typed) => {
  const content = await until(() => messageBox()?.querySelector('.cm-content'));
  if (!content) {
    throw new Error('The chat has no message box.');
  }
  const view = content.cmTile?.view ?? content.cmView?.view;
  content.focus();
  document.execCommand('insertText', false, typed);
  const offered = await until(() => {
    const list = document.querySelector('[role=listbox][aria-label="Completions"]');
    const options = [...(list?.querySelectorAll('[role=option]') ?? [])].map((option) => option.textContent.trim());
    return options.length > 0 && options;
  }, 5_000);
  view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: '' } });
  return offered ?? [];
};

/** The skill dialog's name field and its button, while the dialog is open. */
export const skillDialog = () => document.querySelector('[data-testid="crossSpace.skillDialog"]');

const SETTINGS = 'com.collectiveleap.plugin.crossSpace.capability.settings';

/**
 * Removes the skills a check made, from the plugin's settings and from the registry. A test aid: it reaches into
 * Composer's plugin manager, which the plugin itself never does, so a check leaves no test skill on the person's
 * other devices.
 */
export const removeTestSkills = (namePrefix) => {
  const { manager } = globalThis.composer;
  const [atom] = manager.capabilities.getAll({ identifier: SETTINGS });
  const settings = manager.registry.get(atom);
  const skills = Array.isArray(settings?.skills) ? settings.skills : [];
  const removed = skills.filter((skill) => skill.name.startsWith(namePrefix));
  manager.registry.set(atom, { ...settings, skills: skills.filter((skill) => !removed.includes(skill)) });
  const registry = client().graph.registry;
  for (const entity of registry.list().filter((entity) => entity.name?.startsWith(namePrefix))) {
    registry.remove(entity.id);
  }
  return removed.map((skill) => skill.name);
};

/**
 * Makes a test document in `space` a skill through the plugin's operation, as confirming the dialog does (T-17 checks
 * the dialog itself). Returns the document's address and the command a session offers for it.
 */
export const makeTestSkill = async (space, name, content) => {
  const address = await createDocument(space, name, content);
  await globalThis.composer.invoke('dxn:com.collectiveleap.operation.crossSpace.addSkill', { document: address, name });
  return { address, slash: `/${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` };
};

/** Picks the skill offered for `slash` in the open chat's message box, as a person picks it from the list. */
export const pickSkill = async (slash) => {
  const offered = () =>
    [...document.querySelectorAll('[role=listbox][aria-label="Completions"] [role=option]')].find((element) =>
      element.textContent.trim().startsWith(slash),
    );
  // Found again on each try, since a chat that has just opened replaces its message box.
  const clear = () => {
    const content = messageBox()?.querySelector('.cm-content');
    const view = content?.cmTile?.view ?? content?.cmView?.view;
    view?.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: '' } });
    return content;
  };
  // The list is worked out as the person types, so a skill added since is listed only when typed again.
  const option = await until(async () => {
    const content = clear();
    if (!content) {
      return false;
    }
    content.focus();
    document.execCommand('insertText', false, slash);
    await wait(1500);
    return offered() ?? false;
  }, 30_000);
  if (!option) {
    clear();
    throw new Error(`The chat offers no "${slash}".`);
  }
  for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
    option.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
  }
  return until(() => !offered() && slash, 5_000);
};

/** How many times the page shows `expected`. */
export const count = (expected) => text().split(expected).length - 1;

/** Waits until the page shows `expected` once more than it did before `run` ran. */
export const showsOnceMore = async (expected, run, ms = 180_000) => {
  const before = count(expected);
  await run();
  return until(() => count(expected) > before && `"${expected}" shown ${count(expected)} times`, ms);
};

/** Keeps a check's state across a reload of the page, for a scenario about Composer starting again. */
export const kept = (id) => ({
  get: () => JSON.parse(sessionStorage.getItem(`crossSpaceChecks.${id}`) ?? 'null'),
  set: (value) => sessionStorage.setItem(`crossSpaceChecks.${id}`, JSON.stringify(value)),
  clear: () => sessionStorage.removeItem(`crossSpaceChecks.${id}`),
});
