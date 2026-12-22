# plugin-cross-space

A Composer plugin that lets a person bring a document from another of their spaces into the space they are working
in. `PLUGIN.mdl` is its spec. `docs/what-composer-already-does.md` records what Composer already provides for it.

## How this plugin is built and delivered

- Build and deliver it by DXOS's external-plugin path: the `dxos:composer-plugin-dev` skill and the guide that skill
  downloads.
- Use the DXOS monorepo's API skills only as reference, read from GitHub at
  `https://github.com/dxos/dxos/blob/main/.agents/skills/<name>/SKILL.md`: `echo`, `effect`, `operations`,
  `composer-ui`, `composer-plugins`, `code-style`. Their commands assume the monorepo's tools; adapt them to this
  repository.
- Do not read or change anything in a local checkout of the DXOS monorepo (`~/sandbox/dxos`).

## Publishing and checks

- The plugin is delivered through DXOS's private registry, listed only to Steve's Composer identity. Claude installs each
  new version in Steve's Composer Preview in Brave: Plugins → Registry → Cross-space → Details → Install version.
  Steve updates his other devices signed in as that identity. Follow the skill's `PUBLISHING.md`, with these
  additions:
  - Start from `origin/main`. A local `main` may be behind it.
  - Raise `version` in `package.json` before each publish. A version publishes once.
  - `dx` is installed once for the machine, in place of the copy in `.dxos/` that `PUBLISHING.md` step 1 sets up, so
    every worktree and session can run it (concern 20). Its version is the `@dxos/cli` build of the commit that ends the
    `@dxos/app-framework` version in `package.json`:
    `npm view @dxos/cli versions --json | grep -o '[^"]*-next-<commit>'`, then `npm install -g @dxos/cli@<version>`.
  - Call `dx` as `DYLD_LIBRARY_PATH=/opt/homebrew/opt/sqlite/lib DX_PROFILE=preview-composer-space dx …`.
    `DX_PROFILE` chooses the profile in `~/.config/dx/profile/` that holds the login and names Composer Preview's
    servers; `dx halo identity` prints its `identityDid`. On macOS, `dx` needs SQLite 3.45 or newer and macOS ships
    3.43, so `DYLD_LIBRARY_PATH` makes it load Homebrew's SQLite (concern 18).
  - Every `dx` command ends with a "403 Forbidden" error from a telemetry upload, after doing its work. Keep the whole
    output of a publish, and confirm the new version in the registry: Cross-space's Details list its versions.
  - `dx account login` can print its approval link as a blank line. Build it from the code and the port `dx` listens
    on: `https://preview.composer.space/?cliLogin=http://127.0.0.1:<port>/cli-login&cliLoginState=<code>`,
    URL-encoded. `lsof -nP -a -c dx -iTCP -sTCP:LISTEN` names the port.
  - Keep `vendor: false` in `vite.config.ts`. With the `vendor/` folder the private upload fails (concern 19).
- A plugin cannot be loaded by URL from a static host such as GitHub Pages, because Composer's loader sends tracing
  headers those hosts refuse (concern 17).
- Claude runs the checks and the release end to end, in Composer Preview in Brave through Claude in Chrome:
  1. Start the Vite dev server, `npx vite`, which serves the plugin and `checks/`.
  2. In Composer, open the gear → Plugins, click Enable under Dev Server, and reload. Confirm the page runs the
     dev server's code by something the change shows.
  3. Run every check. In the page:
     `const checks = await import(`http://localhost:3967/checks/run.js?t=${Date.now()}`)`, then
     `checks.start('T-1', 'T-2', …)`, then `checks.status()` until `done` is true.
  4. Click Disable under Dev Server.
  5. When every check passes, raise the version, publish, and install the new version from the registry.
  6. Reload, run T-1 on the installed copy, and stop the dev server.
- A check that needs Markdown's "/" menu pauses with `status().waitingFor` set to `"/"`, because the menu opens only
  for a real keystroke. The check adds an empty last line to the open document. Click a line of the document's text
  through Claude in Chrome, press ⌘End to reach that empty line, type "/", then set
  `globalThis.__crossSpaceChecks.waitingFor = undefined`. The check carries on from there.
- T-19 checks a session after Composer starts again. Its first run stops with `status().waitingFor` set to `"reload"`;
  reload the page, then start T-19 again, and it checks the session from there. Run it after the other checks, since
  the reload ends any check still running.
- T-11 deletes the test space "Cross-space test: Research"; the other checks create it again.

## Spec and tests

- Keep `PLUGIN.mdl` in its current format, with its given/when/then scenarios.
- Each piece of behaviour lands with a test that runs its scenario.
- This repository keeps no feature map, no review files, and runs no deus checks.

## Definition of success

- Build every requirement in `PLUGIN.mdl` as its target states it. The target is the feature as approved before any
  trade-off; trade-offs already decided are not tried again.
- Build only in this repository. Never change DXOS or Composer code.
- A requirement counts as built when it uses only what Composer offers plugins: an extension point, an operation, or
  an exported package, even through a copied name. Reading Composer's internal state or its page does not count.
- When a requirement cannot be built, keep it in the spec as the target and add a decision beside it saying what is
  not built, why, and what holds meanwhile.
- Add each Composer cause that stops a requirement to `docs/concerns-for-dxos.md`, to raise with the DXOS team.
- Prove each built scenario in the person's Composer Preview in Brave, through Claude in Chrome, in the two test
  spaces "Cross-space test: Work" and "Cross-space test: Research". Never use the person's own spaces for tests.
- Keep every scenario as repeatable tests at three levels:
  - a Vitest test;
  - a script in `checks/`, named after the scenario, that Claude runs in Brave;
  - a Playwright test, kept ready for a pipeline. A fresh browser cannot sign in to Composer yet (see
    `playwright.config.ts`), so these tests are not run, and "all the tests" means the Vitest tests and the checks in
    Brave.
- Work moves with two stops: approval of the spec, then a final report. Ask before pushing or merging.
