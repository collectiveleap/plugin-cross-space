# What Composer already does for a document from another space

Found 2026-12-15 by reading Composer's code against `PLUGIN.mdl`, before this plugin had any code. Code locations
are in the `dxos/dxos` repository at commit `2a3c74cfd8`; each names a file and the symbol in it.

In short: ECHO loads a reference to another open space, the Markdown editor draws such a reference as a link or as
content, the assistant's context can hold one, and opening a placed document opens it in its own space. The plugin
must build the "/" search over every space, the step that places or adds the chosen document, and opening a closed
space. Nothing in Composer covers the read-only and labelling requirements of F-2. The largest gap in what exists is
testing: no test exercises a document from another space in Markdown or in the assistant, and no automated test, in
this repository or in Composer, runs any of the scenarios T-1 to T-13.

## What already works

Each requirement below works in part; what is missing is stated with it.

**F-1.1, a document from another space behaves as one from the current space.** The general guarantee rests on ECHO.
A reference to an object in another space loads while that space is open, and survives the referring database
closing and reopening; a test covers both. Its companion test is skipped (see the last section).

- Code: `packages/core/echo/echo-client/src/hypergraph.ts`, `HypergraphImpl`.
- Test: `packages/core/echo/echo-client-e2e/src/hypergraph.test.ts`.

**F-1.3, placing the document as a link or as its content.** Given a reference whose address names another space,
the Markdown editor draws it as a link chip or, placed with "!", as the object's content. The content placement
resolves the reference through the document's database, which reaches other open spaces. No test places a document
from another space. The step that places the chosen document is what the plugin must build.

- Code: `packages/plugins/plugin-markdown/src/extensions/object-embeds.tsx`, `objectEmbeds` — turns each object link
  into a chip or a content placement.
- Code: `packages/plugins/plugin-markdown/src/components/PreviewComponent/PreviewComponent.tsx`, `PreviewComponent`
  — resolves the reference through the document's database and draws the object.

**F-1.4, adding the document to an assistant session.** The session's binder adds references to its context and
loads each one, wherever it lives. Composer's own way in, a mention in a message, drops mentions of objects in
another space. No test binds an object from another space. The step that adds the chosen document is what the
plugin must build.

- Code: `packages/core/compute/assistant/src/session/AiContext.ts`, `Binder`.
- Code: `packages/plugins/plugin-assistant/src/hooks/useObjectMentions.ts`, `resolveMentions` — where mentions of
  another space are dropped.

**F-1.5, an agent reads the document.** The binder loads every bound reference, so a document from another space
added to a session should reach the agent once its space is open; no test shows it. Whether an agent can read a
document placed in the document its session was opened on was not traced (see below).

- Code: `packages/core/compute/assistant/src/session/AiContext.ts`, `Binder`.

**F-1.6, opening the reference opens the document in its own space.** Opening a content placement asks the layout to
open the object, and builds the navigation path from the object's own database, which names its own space. No test
opens a placement from another space. Opening a link chip was not traced (see below), so it is not counted as
working.

- Code: `packages/plugins/plugin-markdown/src/components/PreviewComponent/PreviewComponent.tsx`, `PreviewComponent`
  — a click on the placement asks the layout to open the object.
- Code: `packages/sdk/app-toolkit/src/app/GraphPath.ts`, `getObjectPathFromObject` — builds the path from the
  object's own space.

**F-1.8, the reference shows the document is unavailable.** A content placement whose object does not load, or is
deleted, shows as unavailable. No test covers it, nor a person who has left the space. How a link chip shows an
unavailable document was not traced. A session drops a context object that cannot load, with only a log warning.

- Code: `packages/plugins/plugin-markdown/src/components/PreviewComponent/PreviewComponent.tsx`, `PreviewComponent`.

## What the plugin must build

**F-1.2, the "/" search over every space.** Nothing offers it. The link search in a Markdown document and the mention
search in an assistant session each search one space's database.

**F-1.7, opening a closed space when the document is placed or added.** Nothing does it in Markdown or the assistant.
Composer's messenger already opens a closed space before loading a link into it (`plugin-messenger`, `loadLink`).

**F-2.1, showing the space a document comes from.** Composer has no label for an object's space on a link chip, a
placement or a context entry.

**F-2.2, showing a document from another space as read-only.** Read-only is app-wide in Composer; nothing applies it
to one object.

**F-2.3, stopping an agent changing a document from another space.** Composer lets a session's agent write any object
it can load.

**F-2.4, the "@" search over every space.** The link search and the mention search each search one space's database.

**F-2.5, opening a closed space when a reference is read.** Only the messenger opens a closed space, and only for a
notification link.

**F-2.6, telling an agent a document is unavailable.** The session drops a context object that cannot load, with only
a log warning.

## Two paths not yet traced

- **Opening a link chip.** What happens when the person opens a reference drawn as a link chip, rather than as
  content, was not followed through the code. It bears on F-1.6, and on how a link chip shows an unavailable document
  (F-1.8).
- **An agent reading a document placed in its session's document.** Whether an agent in a session opened on a
  document can read a document from another space placed in it was not followed through the code. It bears on F-1.5
  and scenario T-7.

## ECHO's skipped test

ECHO's test that a reference to another space resolves when the referring database loads is skipped and marked
broken. It is the companion of the passing test that such a reference survives the database closing and reopening.

- Test: `packages/core/echo/echo-client-e2e/src/hypergraph.test.ts`.
