# Composer behaviour with no spec

Found 2026-12-14 while specifying cross-space document references. Each item is behaviour the code
has today that no `.mdl` spec states. Absences were found by searching the named specs, not by reading
every spec in the repo, so each is "not found", not "proven absent".

Paths are in the `dxos/dxos` repository at commit `2a3c74cfd8`; code paths under a heading are
relative to that plugin's package.

## plugin-markdown (`packages/plugins/plugin-markdown/PLUGIN.mdl`)

1. **Placing an object as its content.** Typing `@@` and picking an object places it on its own line,
   showing its content (section or card).
   - Code: `src/hooks/useLinkQuery.ts:21-30` (insert), `src/extensions/object-embeds.tsx:22`,
     `src/components/PreviewComponent/PreviewComponent.tsx`.
   - Nearest spec: F-4 "Inline References" (F-4.1–F-4.3) covers links only. The only other mention
     is line 160, a preview card's `desc`.
   - Tests: rendering is tested (`PreviewComponent.test.tsx:105`); no test of the `@@` insertion was
     found.
2. **A placed object that is deleted or cannot load shows as unavailable.**
   - Code: `src/components/PreviewComponent/PreviewComponent.tsx:132-151`.
   - Nearest spec: none.
3. **Behaviour on a read-only host.** The editor opens in `readonly` view mode and drops the
   view-mode switch when the host contributes `ReadOnly`.
   - Code: `src/capabilities/MarkdownContainer.tsx:28-55`.
   - Nearest spec: F-2.1 lists `readonly` as a view mode. There is no "Read-only Host" feat, as
     plugin-tldraw (F-9) and plugin-assistant (F-10) have.

## plugin-assistant (`packages/plugins/plugin-assistant/PLUGIN.mdl`)

4. **An agent reads the objects in its conversation's context.**
   - Code: `packages/core/compute/assistant/src/session/AiContext.ts` (`Binder`, `_resolve`).
   - Nearest spec: F-6.3 states only that the binding schema exists. Requirements in the assistant,
     agent and compute specs were searched for "context", "bound", "binding".
5. **Objects added to a conversation's context stay until removed.** Each bind and unbind is
   appended to the conversation's feed.
   - Code: `AiContext.ts:489-595`.
   - Nearest spec: test QA-3's steps ("Send the message", "Remove an object from context") exercise
     it; no requirement states it.
6. **A context object that cannot load is dropped silently.** The agent is not told; only a log
   warning records it. Worth a decision on whether this is intended.
   - Code: `AiContext.ts:656-677`.
   - Nearest spec: none.
7. **Mentions from another space are not added to context.** An `@` mention whose object lives in
   another space is ignored when the message is sent.
   - Code: `src/hooks/useObjectMentions.ts:34-39` (`isMention`).
   - Nearest spec: none.

## plugin-messenger (`packages/plugins/plugin-messenger/PLUGIN.mdl`)

8. **Following a notification to an object in a closed space opens that space first.**
   - Code: `src/materializer/link.ts:14-28`.
   - Nearest spec: F-2.2 says the linked object is opened; it does not mention a closed space.
