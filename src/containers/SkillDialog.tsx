import React, { useCallback, useRef, useState } from 'react';

import * as Hooks from '@dxos/app-framework/Hooks';
import * as Button from '@dxos/react-ui/Button';
import * as Dialog from '@dxos/react-ui/Dialog';
import * as Field from '@dxos/react-ui/Field';
import * as Input from '@dxos/react-ui/Input';
import * as Layout from '@dxos/react-ui/Layout';
import * as SystemButton from '@dxos/react-ui/SystemButton';

import * as CrossSpaceOperation from '../types/CrossSpaceOperation.ts';

export type SkillDialogProps = {
  /** Address of the document made a skill. */
  document: string;
  /** The name the dialog starts with: the document's name. */
  name: string;
};

/** PLUGIN.mdl F-3.1: names the skill made from a document, starting with the document's name. */
export const SkillDialog = ({ document, name: initialName }: SkillDialogProps) => {
  const { invokePromise } = Hooks.useOperationInvoker();
  const [name, setName] = useState(initialName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  const handleConfirm = useCallback(async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a name for the skill.');
      return;
    }
    setSaving(true);
    const { error } = await invokePromise(CrossSpaceOperation.AddSkill, { document, name: trimmed });
    setSaving(false);
    if (error) {
      setError(`Couldn't make the skill: ${error.message}`);
    } else {
      closeRef.current?.click();
    }
  }, [document, name, invokePromise]);

  return (
    <Dialog.Content data-testid='crossSpace.skillDialog'>
      <Dialog.Header>
        <Dialog.Title>Make this document a skill</Dialog.Title>
        <Dialog.CloseTrigger asChild>
          <SystemButton.Close ref={closeRef} />
        </Dialog.CloseTrigger>
      </Dialog.Header>
      <Dialog.Body>
        <Layout.Flex column gap='lg'>
          <Field.Root validationValence={error ? 'error' : undefined}>
            <Field.Label>Skill name</Field.Label>
            <Input.Root
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  void handleConfirm();
                }
              }}
              disabled={saving}
              autoFocus
              data-testid='crossSpace.skillDialog.name'
            />
            {error && <Field.HelperText>{error}</Field.HelperText>}
          </Field.Root>
        </Layout.Flex>
      </Dialog.Body>
      <Dialog.Footer>
        <Button.Root
          variant='primary'
          disabled={saving}
          onClick={() => void handleConfirm()}
          data-testid='crossSpace.skillDialog.confirm'
        >
          Make skill
        </Button.Root>
      </Dialog.Footer>
    </Dialog.Content>
  );
};
