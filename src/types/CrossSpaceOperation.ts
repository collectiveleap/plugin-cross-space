import * as Schema from 'effect/Schema';

import * as Capability from '@dxos/app-framework/Capability';
import * as Operation from '@dxos/compute/Operation';
import { DXN } from '@dxos/echo';

export const SearchResult = Schema.Struct({
  uri: Schema.String.annotate({ description: 'URI of the document.' }),
  label: Schema.String.annotate({ description: 'Name of the document.' }),
  spaceId: Schema.String.annotate({ description: 'Id of the space the document is in.' }),
  spaceName: Schema.String.annotate({ description: 'Name of the space the document is in.' }),
});

export type SearchResult = Schema.Schema.Type<typeof SearchResult>;

/** PLUGIN.mdl F-1.2: searches the documents in every space the person belongs to, the current space's first. */
export const Search = Operation.make({
  meta: {
    key: DXN.make('com.collectiveleap.operation.crossSpace.search'),
    name: 'Search every space',
    description: 'Finds documents whose name contains the query, in every space; the current space first.',
    icon: 'ph--magnifying-glass--regular',
  },
  input: Schema.Struct({
    query: Schema.String.annotate({ description: 'Text the document name contains.' }),
    spaceId: Schema.String.annotate({ description: 'Id of the space the person is working in.' }),
  }),
  output: Schema.Struct({ results: Schema.Array(SearchResult) }),
  services: [Capability.Service],
});

/** Opens the dialog that searches every space. */
export const OpenSearch = Operation.make({
  meta: {
    key: DXN.make('com.collectiveleap.operation.crossSpace.openSearch'),
    name: 'Search every space',
    description: 'Opens a dialog that searches the documents in every space.',
    icon: 'ph--magnifying-glass--regular',
  },
  input: Schema.Struct({
    spaceId: Schema.optional(
      Schema.String.annotate({ description: 'Id of the space the person is working in; the active space when absent.' }),
    ),
    query: Schema.optional(Schema.String.annotate({ description: 'Text the search starts with.' })),
  }),
  output: Schema.Void,
});

/**
 * What Markdown's "/" menu passes the operation a plugin's entry names: the editor and the cursor position. It is
 * stated here, not imported from `@dxos/plugin-markdown`, because that package pulls in a module Composer does not
 * provide to plugins (`@dxos/ui-editor/types`), and the plugin then fails to load.
 */
export const EditorCommandInput = Schema.Struct({
  subject: Schema.String.annotate({ description: 'Attendable id (or document id) of the editor surface.' }),
  head: Schema.Number.annotate({ description: 'Document offset the command should insert at.' }),
});

/** The Markdown "/" menu's entry: opens the dialog that searches every space. */
export const OpenSearchFromEditor = Operation.make({
  meta: {
    key: DXN.make('com.collectiveleap.operation.crossSpace.openSearchFromEditor'),
    name: 'Search every space',
    description: 'Opens, from a Markdown document, a dialog that searches the documents in every space.',
    icon: 'ph--magnifying-glass--regular',
  },
  input: EditorCommandInput,
  output: Schema.Void,
});
