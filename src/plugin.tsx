import * as Effect from 'effect/Effect';

import * as ActivationEvents from '@dxos/app-framework/ActivationEvents';
import * as Capabilities from '@dxos/app-framework/Capabilities';
import * as Capability from '@dxos/app-framework/Capability';
import * as Plugin from '@dxos/app-framework/Plugin';
import * as Surface from '@dxos/app-framework/Surface';
import * as AppCapability from '@dxos/app-toolkit/AppCapability';
import * as AppSurface from '@dxos/app-toolkit/AppSurface';
import * as AssistantCapabilities from '@dxos/plugin-assistant/AssistantCapabilities';

import config from '../dx.config.ts';
import { SEARCH_DIALOG } from './constants.ts';
import { SearchDialog, type SearchDialogProps } from './containers/SearchDialog.tsx';
import * as MarkdownCapabilities from './types/MarkdownCapabilities.ts';

export const meta = Plugin.getMetaFromConfig(config);

export default Plugin.define(meta).pipe(
  Plugin.addModule({
    id: 'surface',
    activatesOn: ActivationEvents.Startup,
    provides: [Capabilities.ReactSurface],
    activate: () =>
      Effect.succeed([
        Capability.contribute(Capabilities.ReactSurface, [
          Surface.create({
            id: 'searchDialog',
            filter: AppSurface.component<SearchDialogProps>(AppSurface.Dialog, SEARCH_DIALOG),
            component: SearchDialog,
            props: ({ data: { props } }) => props ?? {},
          }),
        ]),
      ]),
  }),
  Plugin.addModule(
    Capability.lazyModule(
      'markdownMenu',
      { provides: [MarkdownCapabilities.MenuExtension], activatesOn: ActivationEvents.Startup },
      () => import('./capabilities/markdown-menu.ts'),
    ),
  ),
  Plugin.addModule(
    Capability.lazyModule(
      'spaceLabels',
      { provides: [MarkdownCapabilities.ExtensionProvider], activatesOn: ActivationEvents.Startup },
      () => import('./capabilities/space-labels.ts'),
    ),
  ),
  Plugin.addModule(
    Capability.lazyModule(
      'slashCommands',
      { provides: [AssistantCapabilities.SlashCommands], activatesOn: ActivationEvents.Startup },
      () => import('./capabilities/slash-commands.ts'),
    ),
  ),
  Plugin.addModule(
    Capability.lazyModule(
      'subjectContext',
      { provides: [AssistantCapabilities.SubjectContext], activatesOn: ActivationEvents.Startup },
      () => import('./capabilities/subject-context.ts'),
    ),
  ),
  Plugin.addModule(AppCapability.skillDefinition(() => import('./capabilities/skill-definition.ts'))),
  Plugin.addModule(
    AppCapability.operationHandler(() => import('./capabilities/operation-handler.ts'), {
      environments: ['browser', 'node', 'tauri'],
    }),
  ),
  // Ships PLUGIN.mdl, so the registry's detail view can open the spec.
  Plugin.addModule(
    AppCapability.pluginAsset({
      pluginId: meta.profile.key,
      path: 'PLUGIN.mdl',
      content: () => import('../PLUGIN.mdl?raw'),
      mimeType: 'application/x-mdl',
    }),
  ),
  Plugin.make,
);
