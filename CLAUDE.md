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
