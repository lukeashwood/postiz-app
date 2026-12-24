'use client';

import React, { useCallback, useState } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { Button } from '@gitroom/react/form/button';
import { deleteDialog } from '@gitroom/react/helpers/delete.dialog';
import { newDayjs } from '@gitroom/frontend/components/layout/set.timezone';
import { createPasskey } from '@gitroom/frontend/components/auth/passkey.utils';

interface Passkey {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
}

const usePasskeys = () => {
  const fetch = useFetch();
  const load = useCallback(async () => {
    return (await fetch('/passkeys')).json();
  }, []);
  return useSWR<Passkey[]>('passkeys', load);
};

// what the list calls the passkey, the device it was made on
const deviceName = () =>
  // an Android phone also says Linux
  ['Android', 'iPhone', 'iPad', 'Mac', 'Windows', 'Linux'].find((device) =>
    navigator.userAgent.includes(device)
  ) || 'Passkey';

const PasskeysComponent = () => {
  const t = useT();
  const fetch = useFetch();
  const toaster = useToaster();
  const { data, mutate } = usePasskeys();
  const [loading, setLoading] = useState(false);

  const addPasskey = useCallback(async () => {
    setLoading(true);
    try {
      const options = await fetch('/passkeys/options', { method: 'POST' });
      if (!options.ok) {
        toaster.show((await options.json()).message, 'warning');
        return;
      }
      const response = await createPasskey(await options.json());
      if (!response) {
        return;
      }
      const add = await fetch('/passkeys', {
        method: 'POST',
        body: JSON.stringify({ name: deviceName(), response }),
      });
      if (!add.ok) {
        toaster.show((await add.json()).message, 'warning');
        return;
      }
      await mutate();
      toaster.show(t('passkey_added', 'Passkey added'), 'success');
    } catch (err: any) {
      toaster.show(
        err?.name === 'InvalidStateError'
          ? t('passkey_exists', 'This device already has a passkey')
          : t('passkey_failed', 'Passkeys do not work in this browser'),
        'warning'
      );
    } finally {
      setLoading(false);
    }
  }, [fetch, mutate, t, toaster]);

  const deletePasskey = useCallback(
    (passkey: Passkey) => async () => {
      if (
        !(await deleteDialog(
          t(
            'are_you_sure_you_want_to_remove_passkey',
            'Are you sure you want to remove this passkey? You will not be able to sign in with it.'
          )
        ))
      ) {
        return;
      }
      const remove = await fetch(`/passkeys/${passkey.id}`, {
        method: 'DELETE',
      });
      if (!remove.ok) {
        toaster.show((await remove.json()).message, 'warning');
        return;
      }
      await mutate();
      toaster.show(t('passkey_removed', 'Passkey removed'), 'success');
    },
    [fetch, mutate, t, toaster]
  );

  return (
    <div className="my-[16px] mt-[16px] bg-sixth border-fifth border rounded-[4px] p-[24px] flex flex-col gap-[24px]">
      <div className="flex items-center justify-between gap-[24px]">
        <div className="flex flex-col">
          <div className="mt-[4px]">{t('passkeys', 'Passkeys')}</div>
          <div className="text-[12px] text-textItemBlur">
            {t(
              'passkeys_description',
              'Sign in with your face, fingerprint or device PIN instead of a password.'
            )}
          </div>
        </div>
        <Button type="button" onClick={addPasskey} loading={loading}>
          {t('add_passkey', 'Add a passkey')}
        </Button>
      </div>
      {data?.map((passkey) => (
        <div
          key={passkey.id}
          className="flex items-center justify-between gap-[24px]"
        >
          <div className="flex flex-col">
            <div className="text-[14px]">{passkey.name}</div>
            <div className="text-[12px] text-textItemBlur">
              {t('passkey_created', 'Added')}{' '}
              {newDayjs(passkey.createdAt).format('D MMM YYYY')}
              {passkey.lastUsedAt &&
                `, ${t('passkey_last_used', 'last used')} ${newDayjs(
                  passkey.lastUsedAt
                ).format('D MMM YYYY')}`}
            </div>
          </div>
          <div
            className="text-[14px] text-red-500 cursor-pointer hover:underline"
            onClick={deletePasskey(passkey)}
          >
            {t('remove', 'Remove')}
          </div>
        </div>
      ))}
    </div>
  );
};

export default PasskeysComponent;
