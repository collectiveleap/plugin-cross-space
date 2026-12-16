# Concerns to raise with the DXOS team

Each concern is something this plugin works around today, and which would be better solved in Composer itself. Each
says what happens, the evidence, where it sits in DXOS's code, what this plugin does instead, and what is to be
decided with the team. Code locations name a package and a symbol, as installed from npm at the pinned snapshot
`0.18.0-next-341bb91`; "Composer Preview" means https://preview.composer.space as served on 2026-12-15.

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
