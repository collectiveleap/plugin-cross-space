import React, { useCallback, useEffect, useState } from 'react';

import * as Hooks from '@dxos/app-framework/Hooks';
import * as ToolkitHooks from '@dxos/app-toolkit/Hooks';
import * as LayoutOperation from '@dxos/app-toolkit/LayoutOperation';
import { SearchList } from '@dxos/react-ui-search';
import * as Dialog from '@dxos/react-ui/Dialog';
import * as SystemButton from '@dxos/react-ui/SystemButton';

import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';

export type SearchDialogProps = {
  /** The space the person is working in; the active space when absent. */
  spaceId?: string;
  /** Text the search starts with. */
  query?: string;
};

/** PLUGIN.mdl F-1.2: searches the documents in every space the person belongs to, the current space's first. */
export const SearchDialog = ({ spaceId: spaceIdProp, query: initialQuery = '' }: SearchDialogProps) => {
  const { invokePromise } = Hooks.useOperationInvoker();
  const activeSpace = ToolkitHooks.useActiveSpace();
  const spaceId = spaceIdProp ?? activeSpace?.id;
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<readonly CrossSpaceOperation.SearchResult[]>([]);

  useEffect(() => {
    const text = query.trim();
    if (!text || !spaceId) {
      setResults([]);
      return;
    }
    let current = true;
    void invokePromise(CrossSpaceOperation.Search, { query: text, spaceId }).then(({ data }) => {
      if (current) {
        setResults(data?.results ?? []);
      }
    });
    return () => {
      current = false;
    };
  }, [invokePromise, query, spaceId]);

  // Placing the chosen document (F-1.3) or adding it to a session (F-1.4) is not built yet; choosing closes the dialog.
  const handleSelect = useCallback(() => {
    void invokePromise(LayoutOperation.UpdateDialog, { state: false });
  }, [invokePromise]);

  return (
    <Dialog.Content data-testid='crossSpace.searchDialog'>
      <Dialog.Header>
        <Dialog.Title>Document from another space</Dialog.Title>
        <Dialog.CloseTrigger asChild>
          <SystemButton.Close />
        </Dialog.CloseTrigger>
      </Dialog.Header>
      <Dialog.Body>
        <SearchList.Root defaultValue={initialQuery} onSearch={setQuery} resetSelectionOnChange>
          <SearchList.Input
            autoFocus
            escapeBehavior='dismiss'
            placeholder='Search every space'
            {...{ [Dialog.DIALOG_AUTOFOCUS_ATTRIBUTE]: '' }}
          />
          <SearchList.Viewport classNames='max-h-[24rem]'>
            {query.trim() && results.length === 0 && <SearchList.Empty />}
            {results.map((result) => (
              <SearchList.Item
                key={result.uri}
                value={result.uri}
                label={result.label}
                icon='ph--file-text--regular'
                onSelect={handleSelect}
              />
            ))}
          </SearchList.Viewport>
        </SearchList.Root>
      </Dialog.Body>
    </Dialog.Content>
  );
};
