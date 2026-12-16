import * as Effect from 'effect/Effect';
import * as Option from 'effect/Option';

import * as Capability from '@dxos/app-framework/Capability';
import { Obj } from '@dxos/echo';
import * as ClientCapabilities from '@dxos/plugin-client/ClientCapabilities';
import { EditorView } from '@dxos/ui-editor';

import * as MarkdownCapabilities from '../types/MarkdownCapabilities.ts';

export type SpaceName = { id: string; name: string };

const label = (text: string, block: boolean) => ({
  content: JSON.stringify(text),
  opacity: '0.7',
  fontSize: '0.875em',
  ...(block ? { display: 'block' } : {}),
});

/**
 * PLUGIN.mdl F-2.1, F-1.8: style rules that show, beside each link and each placed content from another space, the name
 * of the space it comes from, and that it is unavailable when the person is no longer a member of that space. Markdown
 * draws a link as an anchor whose `eid` is the document's address, and placed content inside an element whose
 * `data-widget-root` names that address, so a rule per space can match both.
 */
export const spaceLabelRules = (spaces: readonly SpaceName[], currentSpaceId: string, departed: readonly SpaceName[] = []) =>
  Object.fromEntries([
    ...spaces
      .filter((space) => space.id !== currentSpaceId)
      .flatMap((space) => [
        [`dx-anchor[eid^="echo://${space.id}/"]::after`, label(` · ${space.name}`, false)],
        [`[data-widget-root^="cm-url-echo://${space.id}/"]::before`, label(`From ${space.name}`, true)],
      ]),
    ...departed.flatMap((space) => [
      [`dx-anchor[eid^="echo://${space.id}/"]::after`, label(` · ${space.name} · unavailable`, false)],
      [`[data-widget-root^="cm-url-echo://${space.id}/"]::before`, label(`From ${space.name} · unavailable`, true)],
    ]),
  ]);

// The names of the spaces the person has belonged to, kept on this device so a reference to a space they have left
// still names it once the client no longer knows the space.
const REMEMBERED = 'com.collectiveleap.plugin.crossSpace.spaceNames';

/** Records the names of the person's current spaces, and returns the remembered spaces they no longer belong to. */
export const rememberSpaces = (spaces: readonly SpaceName[], storage: Pick<Storage, 'getItem' | 'setItem'>) => {
  const remembered: Record<string, string> = JSON.parse(storage.getItem(REMEMBERED) ?? '{}');
  for (const space of spaces) {
    if (space.name) {
      remembered[space.id] = space.name;
    }
  }
  storage.setItem(REMEMBERED, JSON.stringify(remembered));
  const current = new Set(spaces.map((space) => space.id));
  return Object.entries(remembered)
    .filter(([id]) => !current.has(id))
    .map(([id, name]) => ({ id, name }));
};

/** PLUGIN.mdl F-2.1: a Markdown document labels what it holds from other spaces with the space it comes from. */
export default Capability.makeModule(
  Effect.fnUntraced(function* () {
    const services = yield* Effect.context<Capability.Service>();
    const provider: MarkdownCapabilities.ExtensionProvider = ({ document }) => {
      const spaceId = document ? Obj.getDatabase(document)?.spaceId : undefined;
      const client = Effect.runSync(
        Capability.getOption(ClientCapabilities.Client).pipe(Effect.provide(services), Effect.map(Option.getOrUndefined)),
      );
      if (!spaceId || !client) {
        return undefined;
      }
      const spaces = client.spaces.get().map((space) => ({ id: space.id, name: space.properties.name ?? '' }));
      return EditorView.theme(spaceLabelRules(spaces, spaceId, rememberSpaces(spaces, localStorage)));
    };
    return Capability.contribute(MarkdownCapabilities.ExtensionProvider, [provider]);
  }),
);
