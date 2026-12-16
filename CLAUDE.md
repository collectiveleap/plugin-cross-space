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
  - a Playwright test that a pipeline can run, where a fresh browser can run the scenario.
- Work moves with two stops: approval of the spec, then a final report. Ask before pushing or merging.
