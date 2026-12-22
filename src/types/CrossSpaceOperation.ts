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

/**
 * What Markdown's "/" menu passes the operation a plugin's entry names: the editor and the cursor position. It is
 * stated here, not imported from `@dxos/plugin-markdown`, because that package pulls in a module Composer does not
 * provide to plugins (`@dxos/ui-editor/types`), and the plugin then fails to load.
 */
export const EditorCommandInput = Schema.Struct({
  subject: Schema.String.annotate({ description: 'Attendable id (or document id) of the editor surface.' }),
  head: Schema.Number.annotate({ description: 'Document offset the command should insert at.' }),
});

/** Where a document chosen from the search is placed: the editor, the cursor position, and as a link or as content. */
export const Placement = Schema.Struct({
  ...EditorCommandInput.fields,
  as: Schema.Literals(['link', 'content']).annotate({ description: 'Place the document as a link or as its content.' }),
});

export type Placement = Schema.Schema.Type<typeof Placement>;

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
    placement: Schema.optional(Placement.annotate({ description: 'Where the chosen document is placed, if anywhere.' })),
    choiceId: Schema.optional(
      Schema.String.annotate({ description: 'Id of a command waiting on the choice, which the dialog reports to.' }),
    ),
  }),
  output: Schema.Void,
});

/** The Markdown "/" menu's link entry: opens the search, and places the chosen document as a link. */
export const SearchToPlaceLink = Operation.make({
  meta: {
    key: DXN.make('com.collectiveleap.operation.crossSpace.searchToPlaceLink'),
    name: 'Link to a document from another space',
    description: 'Opens, from a Markdown document, the search over every space, to place the chosen document as a link.',
    icon: 'ph--link--regular',
  },
  input: EditorCommandInput,
  output: Schema.Void,
});

/** The Markdown "/" menu's content entry: opens the search, and places the chosen document as its content. */
export const SearchToPlaceContent = Operation.make({
  meta: {
    key: DXN.make('com.collectiveleap.operation.crossSpace.searchToPlaceContent'),
    name: 'Content of a document from another space',
    description:
      'Opens, from a Markdown document, the search over every space, to place the chosen document as its content.',
    icon: 'ph--lego--regular',
  },
  input: EditorCommandInput,
  output: Schema.Void,
});

/** PLUGIN.mdl F-1.3: places a document in a Markdown document, as a link or as its content. */
export const Place = Operation.make({
  meta: {
    key: DXN.make('com.collectiveleap.operation.crossSpace.place'),
    name: 'Place a document',
    description: 'Places a document in the Markdown document open in an editor, as a link or as its content.',
    icon: 'ph--link--regular',
  },
  input: Schema.Struct({
    ...Placement.fields,
    uri: Schema.String.annotate({ description: 'URI of the document to place.' }),
    label: Schema.String.annotate({ description: 'Name of the document to place.' }),
  }),
  output: Schema.Void,
  services: [Capability.Service],
});

/**
 * PLUGIN.mdl F-1.4: the search reports what the person chose, or that it closed with no choice, to the command
 * waiting on it.
 */
export const Choose = Operation.make({
  meta: {
    key: DXN.make('com.collectiveleap.operation.crossSpace.choose'),
    name: 'Report a choice from the search',
    description: 'Reports the document chosen in the search, or that it closed with none, to the command waiting on it.',
    icon: 'ph--check--regular',
  },
  input: Schema.Struct({
    choiceId: Schema.String.annotate({ description: 'Id of the command waiting on the choice.' }),
    result: Schema.optional(
      Schema.Struct({
        uri: Schema.String.annotate({ description: 'URI of the chosen document.' }),
        label: Schema.String.annotate({ description: 'Name of the chosen document.' }),
      }),
    ),
  }),
  output: Schema.Void,
});

export type ChooseInput = Operation.Definition.Input<typeof Choose>;

/**
 * PLUGIN.mdl F-1.5: an agent's tool that reads a document from another space. The database skill's read tool reads
 * only from the chat's own space, so it cannot.
 */
export const ReadDocument = Operation.make({
  meta: {
    key: DXN.make('com.collectiveleap.operation.crossSpace.readDocument'),
    name: 'Read a document from another space',
    description:
      'Reads the current name and text of a document from another space. Pass its address as the chat\'s context ' +
      'lists it (echo://<space>/<object>).',
    icon: 'ph--book-open--regular',
  },
  input: Schema.Struct({
    document: Schema.String.annotate({ description: "The document's address, as the chat's context lists it." }),
  }),
  output: Schema.Struct({
    name: Schema.String.annotate({ description: "The document's name." }),
    content: Schema.String.annotate({ description: "The document's current text, in Markdown." }),
  }),
  services: [Capability.Service],
});

export type ReadDocumentOutput = Operation.Definition.Output<typeof ReadDocument>;

/** The Markdown "/" menu's skill entry: opens the dialog that names a skill made from the document being written. */
export const MakeSkill = Operation.make({
  meta: {
    key: DXN.make('com.collectiveleap.operation.crossSpace.makeSkill'),
    name: 'Make this document a skill',
    description: 'Opens, from a Markdown document, the dialog that names a skill made from that document.',
    icon: 'ph--student--regular',
  },
  input: EditorCommandInput,
  output: Schema.Void,
  services: [Capability.Service],
});

/**
 * PLUGIN.mdl F-3.1: makes a document a skill with the name the person confirmed. The skill's instructions are the
 * document's own text, and it is offered in every space.
 */
export const AddSkill = Operation.make({
  meta: {
    key: DXN.make('com.collectiveleap.operation.crossSpace.addSkill'),
    name: 'Make a document a skill',
    description: "Makes a document a skill, offered in every space, whose instructions are the document's own text.",
    icon: 'ph--student--regular',
  },
  input: Schema.Struct({
    document: Schema.String.annotate({ description: 'Address of the document (echo://<space>/<object>).' }),
    name: Schema.String.annotate({ description: 'Name of the skill, as the person confirmed it.' }),
  }),
  output: Schema.Struct({ key: Schema.String.annotate({ description: "The skill's key in the registry." }) }),
  services: [Capability.Service],
});

/**
 * PLUGIN.mdl F-3.7: the Markdown "/" menu's entry that stops using the document being written as a skill. The skill
 * is then no longer offered in any space.
 */
export const RemoveSkill = Operation.make({
  meta: {
    key: DXN.make('com.collectiveleap.operation.crossSpace.removeSkill'),
    name: 'Stop using this document as a skill',
    description: 'Stops using the Markdown document being written as a skill, in every space.',
    icon: 'ph--student--regular',
  },
  input: EditorCommandInput,
  output: Schema.Void,
  services: [Capability.Service],
});
