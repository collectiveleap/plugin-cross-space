import * as Effect from 'effect/Effect';
import React from 'react';

import * as ActivationEvents from '@dxos/app-framework/ActivationEvents';
import * as Capabilities from '@dxos/app-framework/Capabilities';
import * as Capability from '@dxos/app-framework/Capability';
import * as Plugin from '@dxos/app-framework/Plugin';
import * as Surface from '@dxos/app-framework/Surface';
import * as AppGraphBuilder from '@dxos/app-graph/AppGraphBuilder';
import * as AppGraphNode from '@dxos/app-graph/AppGraphNode';
import * as AppCapabilities from '@dxos/app-toolkit/AppCapabilities';
import * as AppCapability from '@dxos/app-toolkit/AppCapability';
import * as AppNode from '@dxos/app-toolkit/AppNode';
import * as AppNodeMatcher from '@dxos/app-toolkit/AppNodeMatcher';
import * as AppSurface from '@dxos/app-toolkit/AppSurface';
import * as AssistantCapabilities from '@dxos/plugin-assistant/AssistantCapabilities';

import config from '../dx.config.ts';
import { SEARCH_DIALOG } from './constants.ts';
import { SearchDialog, type SearchDialogProps } from './containers/SearchDialog.tsx';
import * as MarkdownCapabilities from './types/MarkdownCapabilities.ts';

export const meta = Plugin.getMetaFromConfig(config);

// The guide's first example, "a plugin with its own group in the navigation tree", which the
// composer-plugin-dev skill starts a new plugin from.
const GROUP = 'helloGroup';
const GROUP_TYPE = `${meta.profile.key}.group`;
const PAGE = 'helloPage';

const HelloArticle = () => <div style={{ padding: '2rem', fontSize: '2rem' }}>Hello from a plugin!</div>;

export default Plugin.define(meta).pipe(
  Plugin.addModule({
    id: 'appGraph',
    activatesOn: ActivationEvents.Startup,
    provides: [AppCapabilities.AppGraphBuilder],
    activate: () =>
      Effect.gen(function* () {
        // A group: an uppercase heading in each space's navtree, between CONTENT and SYSTEM.
        const group = yield* AppGraphBuilder.createExtension({
          id: 'helloGroup',
          match: AppNodeMatcher.whenSpace,
          connector: (space) =>
            Effect.succeed([
              AppNode.makeGroup({
                id: GROUP,
                type: GROUP_TYPE,
                label: 'Hello',
                space,
                position: 400,
              }),
            ]),
        });
        // A page in that group. The URL binding is what lets the deck open it.
        const page = yield* AppGraphBuilder.createExtension({
          id: 'helloPage',
          match: AppNodeMatcher.whenNavTreeGroup(GROUP_TYPE),
          url: { key: PAGE, kind: 'singleton', path: [GROUP] },
          connector: (space) =>
            Effect.succeed([
              AppGraphNode.make({
                id: PAGE,
                type: `${meta.profile.key}.page`,
                data: PAGE,
                properties: {
                  label: 'Hello',
                  icon: 'ph--article--regular',
                  selectable: true,
                  draggable: false,
                  droppable: false,
                  space,
                },
              }),
            ]),
        });
        return [Capability.contribute(AppCapabilities.AppGraphBuilder, [...group, ...page])];
      }),
  }),
  Plugin.addModule({
    id: 'surface',
    activatesOn: ActivationEvents.Startup,
    provides: [Capabilities.ReactSurface],
    activate: () =>
      Effect.succeed([
        Capability.contribute(Capabilities.ReactSurface, [
          // Renders the page's article: the node's `data` is the subject.
          Surface.create({
            id: 'helloArticle',
            filter: AppSurface.literal(AppSurface.Article, PAGE),
            component: HelloArticle,
          }),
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
