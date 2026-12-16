import type { Obj } from '@dxos/echo';
import type * as Theme from '@dxos/react-ui/Theme';
import type { EditorView, Extension } from '@dxos/ui-editor';

import * as Plugin from '@dxos/app-framework/Plugin';
import type * as Operation from '@dxos/compute/Operation';

// Markdown's capability slots, made the way `@dxos/plugin-markdown` makes them: a slot is identified by the Markdown
// plugin's namespace and the slot's name, so these reach Markdown's own. They are made here rather than imported
// because importing from `@dxos/plugin-markdown` at runtime pulls in a module Composer does not provide to plugins
// (`@dxos/ui-editor/types`), and the plugin then fails to load.
const MarkdownNamespace = Plugin.namespace('org.dxos.plugin.markdown');

/** An entry in a Markdown document's "/" menu. */
export type MenuExtension = {
  id: string;
  label: Theme.Label;
  icon?: string;
  group: { id: string; label: Theme.Label };
  order?: number;
  operation: Operation.Definition.Any;
};

export const MenuExtension = MarkdownNamespace.make<MenuExtension>()('menuExtension');

/** Editor extensions a plugin adds to Markdown documents, given the document the editor is open on. */
export type ExtensionProvider = (props: { document?: Obj.Unknown }) => Extension | undefined;

export const ExtensionProvider = MarkdownNamespace.make<ExtensionProvider[]>()('extensions');

/** Markdown's registry of open editors, by the editor's id or by the id of the document it is open on. */
export type EditorViewRegistry = {
  get: (attendableId: string) => { view: EditorView; documentId: string } | undefined;
  getByDocumentId: (documentId: string) => { view: EditorView; documentId: string } | undefined;
};

export const EditorViews = MarkdownNamespace.makeSingleton<EditorViewRegistry>()('editorViews');
