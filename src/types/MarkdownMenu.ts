import type * as Theme from '@dxos/react-ui/Theme';

import * as Plugin from '@dxos/app-framework/Plugin';
import type * as Operation from '@dxos/compute/Operation';

/**
 * Markdown's "/" menu slot, made the way `@dxos/plugin-markdown` makes it: the capability is identified by the
 * plugin's namespace and this name, so a contribution here reaches Markdown's menu. It is made here rather than
 * imported because importing from `@dxos/plugin-markdown` at runtime pulls in a module Composer does not provide to
 * plugins (`@dxos/ui-editor/types`), and the plugin then fails to load.
 */
export type MenuExtension = {
  id: string;
  label: Theme.Label;
  icon?: string;
  group: { id: string; label: Theme.Label };
  order?: number;
  operation: Operation.Definition.Any;
};

export const MenuExtension = Plugin.namespace('org.dxos.plugin.markdown').make<MenuExtension>()('menuExtension');
