import * as Effect from 'effect/Effect';
import * as Option from 'effect/Option';

import * as Capability from '@dxos/app-framework/Capability';
import { Obj } from '@dxos/echo';
import * as ClientCapabilities from '@dxos/plugin-client/ClientCapabilities';
import { EditorView } from '@dxos/ui-editor';

import * as MarkdownCapabilities from '../types/MarkdownCapabilities.ts';

export type SpaceName = { id: string; name: string };

/**
 * PLUGIN.mdl F-2.1: style rules that show, beside each link and each placed content from another space, the name of
 * the space it comes from. Markdown draws a link as an anchor whose `eid` is the document's address, and placed
 * content inside an element whose `data-widget-root` names that address, so a rule per space can match both.
 */
export const spaceLabelRules = (spaces: readonly SpaceName[], currentSpaceId: string) =>
  Object.fromEntries(
    spaces
      .filter((space) => space.id !== currentSpaceId)
      .flatMap((space) => [
        [
          `dx-anchor[eid^="echo://${space.id}/"]::after`,
          { content: JSON.stringify(` · ${space.name}`), opacity: '0.7', fontSize: '0.875em' },
        ],
        [
          `[data-widget-root^="cm-url-echo://${space.id}/"]::before`,
          { content: JSON.stringify(`From ${space.name}`), display: 'block', opacity: '0.7', fontSize: '0.875em' },
        ],
      ]),
  );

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
      return EditorView.theme(spaceLabelRules(spaces, spaceId));
    };
    return Capability.contribute(MarkdownCapabilities.ExtensionProvider, [provider]);
  }),
);
