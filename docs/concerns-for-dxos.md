# Concerns to raise with the DXOS team

Each concern is something this plugin works around today, and which would be better solved in Composer itself. Each
says what happens, the evidence, where it sits in DXOS's code, what this plugin does instead, and what is to be
decided with the team. Code locations name a package and a symbol, as installed from npm at the pinned snapshot
`0.18.0-next-341bb91`; "Composer Preview" means https://preview.composer.space as served from 2026-12-15 to
2026-12-22.

## The concerns

1. An agent cannot read a document from another space, even when that document is in its chat's context.
2. A tool in Composer Preview's build has no way to see its chat's context, so a plugin cannot limit which documents
   an agent reads.
3. A plugin that imports `@dxos/plugin-markdown` fails to load in Composer Preview, because Preview does not provide a
   module that package needs.
4. A plugin author cannot tell which DXOS build Composer Preview runs, and Preview's build differs from the `@next`
   snapshot plugins are told to pin to.
5. The `@dxos/client` package from npm cannot create a space, because it needs a patch to `@automerge/automerge-repo`
   that only DXOS's own repository applies.
6. Vite's dev server can answer Composer with "outdated" for a dependency it has prepared again, and Composer then
   fails to load the plugin.
7. Node cannot load `@dxos/react-ui-list`, so a plugin's tests need Vite to load that package for them.
8. `Config2` is undefined in Vitest when `vite.config.ts` loads `composerPlugin`, so a plugin's tests need a separate
   Vitest config.
9. The test app cannot run an agent's tool as a chat runs it, so a plugin's tests run the tool through Composer's
   operation runner rather than through a chat.
10. Composer asks plugins for a document's context only when it opens or creates that document's companion chat, not
    when the document is added to a session in another way. A chat started with New Chat beside the document gets
    none of its context, not even the document itself.
11. Markdown's "@" search, and the assistant's, read only the current space, and a plugin cannot widen them to every
    space.
12. Composer offers no point at which a plugin acts before a reference is read, so a plugin cannot open a closed space
    when one of its documents is read.
13. An object an agent cannot load is dropped from its session without notice, and a plugin cannot tell the agent it
    is unavailable.
14. Assistant lists what a session includes by each object's name alone, and a plugin cannot add the space an object
    comes from.
15. Markdown gives a plugin's editor extension the document an editor shows, not the document it is placed in, so a
    plugin cannot make a placed document read-only while its original stays editable.
16. A built plugin is tied to the one `@next` snapshot it was compiled against, while Composer Preview is rebuilt every
    night, so a plugin that loads today can stop loading after a rebuild, until it is rebuilt and republished against
    a newer snapshot. Its manifest lists the exact version of each `@dxos/*` package it was built with; whether
    Composer checks those versions is not yet known. This plugin, pinned to `0.18.0-next-341bb91`, already met two
    differences: Preview's build has no `Harness` in `@dxos/assistant` and no `Operation.toolName`. Concern 4 makes
    the coupling hard to manage, because the author cannot see which build Preview runs.
17. Composer's "Load from URL" fetches a plugin's manifest through Effect's HTTP client, which adds `traceparent` and
    `b3` headers to every request (`TracerPropagationEnabled` defaults to true in `effect/http/HttpClient`). Those
    headers make the browser send an `OPTIONS` check first, which GitHub Pages answers with 405, Cloudflare Pages with
    405 and micro.blog with 404, so Composer reports `fetch-failed` and a plugin cannot be loaded from those hosts.
    From Composer Preview, a plain `fetch` of the same manifest on GitHub Pages returns 200, and the same `fetch` with
    either header added fails. The loader is `fetchManifest` in `@dxos/app-framework/PluginManifest`. This plugin is
    installed from DXOS's private registry instead, whose server allows both headers.
18. On macOS, the `dx` command-line tool fails to start with "SQLite 3.43.2 is below the 3.45.0 the index requires":
    it loads the system's SQLite, and macOS ships 3.43.2. `dx` offers no setting to choose another SQLite. This
    plugin sets `DYLD_LIBRARY_PATH=/opt/homebrew/opt/sqlite/lib` on each call to `dx`, so it loads Homebrew's SQLite
    3.53.3.
19. `dx registry publish --private` fails with "Worker exceeded memory limit" when the build holds the `vendor/` folder
    that `composerPlugin` adds by default: 73 MB for this plugin. The `vendor/` folder lets a plugin's modules run on
    DXOS's servers. The public upload streams its files, while the private upload goes to a separate endpoint,
    `uploadPrivatePluginBundle` in `@dxos/edge-client`. This plugin builds with `vendor: false`, since none of its
    modules run on DXOS's servers; its private upload is then 268 KB and succeeds.
20. DXOS describes two different ways to set up the `dx` command-line tool. The plugin publishing guide
    (`docs/plex/publishing-plugins.md`, step 1) installs it once for the machine with `npm install -g @dxos/cli`. That
    command names no version, so it installs npm's `latest` tag: 0.17.0 on 2026-12-17, older than the `@next` snapshot
    plugins are told to pin to. The `composer-plugin-dev` skill's `PUBLISHING.md` installs a copy pinned to the
    snapshot into the project's `.dxos/` folder, with a wrapper that names a profile and a config file, and the skill
    has `.gitignore` exclude `.dxos/`. Each new git worktree of a plugin therefore starts without `dx`, and has to set
    it up again or call another worktree's copy. This plugin installs `@dxos/cli@0.18.0-next-341bb91` once for the
    machine, matching its SDK pin, and chooses its profile with `DX_PROFILE=preview-composer-space`. That profile, under
    `~/.config/dx/profile/`, holds the login and names the same servers as Composer Preview, so every worktree shares
    it.
21. A skill whose instructions cannot be read stops every request in a session that has the skill on: the assistant
    answers "AI service error", and the session cannot be used until the skill is taken out of Composer's registry.
    A plugin cannot let the session carry on without that one skill. This plugin's skills are documents in the
    person's spaces, so closing the space that holds one made every session with that skill on fail; seen in
    Composer Preview on 2026-12-21, with "Resolver is not set" from `AiSession.createRequest`. Nor can a plugin open
    the closed space when a session reads the skill (concern 12). This plugin offers a skill only while its
    document's space is open on this device (decision D-25 in `PLUGIN.mdl`).
22. A session binds a skill from Composer's registry by its registry name (`dxn:<key>`), and an agent that runs on
    EDGE looks that name up in EDGE's own registry (`AgentService.ts` in `@dxos/agent-runtime`: "EDGE spawns by key
    from its own registry, which holds no process a plugin contributed"). A skill a plugin adds to the registry in
    the person's browser is therefore unknown on EDGE, so a turn that runs there cannot follow it. Composer Preview
    could not show this on 2026-12-21: a chat set to run on EDGE stayed at "Starting agent", with or without a
    skill, and the console reported "agent admin not added by EDGE" for the test spaces. A plugin has no way to put
    a skill in EDGE's registry (decision D-26 in `PLUGIN.mdl`).
23. A new version of a plugin installed from the registry does not stay installed. Installed plugins are shared
    across the person's devices through the settings space, under `org.dxos.app-framework.plugins.installed`. At
    startup Composer writes that shared list over the device's own (`installedPlugins` in
    `plugin-space/src/capabilities/settings-sync/binding.ts`), but an install on a device is never written back to
    the shared list: that direction is read only when something else triggers it, since `UrlLoader`'s store sends no
    change notice. So a device runs the new version for one load, and during that load its own list is rewritten to
    the old version, which it runs from the next start. Seen in Composer Preview in Brave on 2026-12-22: after
    "Update" to Cross-space 0.1.3, the next load ran 0.1.3 while the device's list already read 0.1.0, and the load
    after that ran 0.1.0; the person's Mac desktop app, updated to 0.1.3, shares the same list. "Use a different
    plugin set on this device" does not help, because it keeps only which plugins are turned on
    (`AppSettings.PLUGINS_NAMESPACE`), not their installed versions. Composer can keep a settings namespace on one
    device (`takeLocal` in `settings-sync.ts`), but offers no control that does so for installed versions. This
    plugin's new versions therefore reach none of the person's devices; to run one, it is updated again before each
    load.

## 1. An agent cannot read a document from another space, even when that document is in its chat's context

**What happens.** A document from another space can be in a chat's context: the context drawer lists it, and the
agent's instructions name it by its address. When the agent reads it with the database skill's read tool, the tool
answers "Entity not found". Asked what "Pricing notes" (in the space "Research") says, from a chat in the space
"Work", the agent replied that it could not open the document because it lives in a space it does not have access
to.

**Evidence.**

- The agent's reply above, in a chat in Composer Preview opened on a document in "Work" with "Pricing notes" from
  "Research" placed in it.
- The same read tool, run through the Composer connector against "Work", fails with `EntityNotFoundError` for the
  address of "Pricing notes"; run against "Research", it returns the document.
- In this plugin's test app, the same load through the database of "Work" does reach "Research". So the limit is in
  how Composer runs the tool, not in ECHO's references, and no headless test shows it.

**Where it sits.**

- `@dxos/plugin-space`, `SpaceOperation.GetObjects` and its handler in `get-objects.ts`: loads each reference through
  the database the operation is given.
- `@dxos/plugin-space`, `DatabaseSkill`: its instructions describe it as reading "the current space".
- `@dxos/assistant`, `formatObjects`: lists each context object's address in the agent's instructions, including
  addresses in other spaces, which the agent then cannot read.

**What this plugin does instead.** It adds its own skill, "Documents from other spaces", with one tool that reads a
document from the document's own space. The skill is switched on for a chat whenever the plugin adds a document from
another space to it. The agent now has two read tools and must pick this one for these documents; the skill's
instructions tell it to, but a model can still pick wrongly.

**To decide with the team.**

- Should a chat's read tool reach every space its context names, and only those?
- If not, what is the intended way for an agent to read an object from another space in its context?
