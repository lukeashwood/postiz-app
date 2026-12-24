'use client';

import { useCallback, useRef } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { getPasskey } from '@gitroom/frontend/components/auth/passkey.utils';
export const PasskeyProvider = () => {
  const fetch = useFetch();
  const t = useT();
  const toaster = useToaster();
  const loading = useRef(false);
  const gotoLogin = useCallback(async () => {
    // a second request while the browser is asking cancels the first
    if (loading.current) {
      return;
    }
    loading.current = true;
    const tryAgain = t(
      'passkey_try_again',
      'Could not sign in, please try again later'
    );
    try {
      const load = await fetch('/auth/passkey/options', { method: 'POST' });
      if (!load.ok) {
        toaster.show(tryAgain, 'warning');
        return;
      }
      const { id, options } = await load.json();
      const response = await getPasskey(options);
      if (!response) {
        return;
      }
      const login = await fetch('/auth/passkey', {
        method: 'POST',
        body: JSON.stringify({ id, response }),
      });
      if (!login.ok) {
        toaster.show(
          login.status === 400 ? await login.text() : tryAgain,
          'warning'
        );
      }
    } catch (err) {
      toaster.show(
        t('passkey_failed', 'Passkeys do not work in this browser'),
        'warning'
      );
    } finally {
      loading.current = false;
    }
  }, [fetch, t, toaster]);
  return (
    <div
      onClick={gotoLogin}
      className={`cursor-pointer flex-1 bg-white border border-newTableBorder shadow-button h-[52px] rounded-[10px] flex justify-center items-center text-[#0E0E0E] gap-[5px]`}
    >
      <div>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          width="21px"
          height="21px"
          fill="none"
          stroke="#0E0E0E"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="8" cy="15" r="4.5" />
          <path d="M11.2 11.8L20 3M16 7l3 3M13.5 9.5l2 2" />
        </svg>
      </div>
      <div className="block xs:hidden">{t('passkey', 'Passkey')}</div>
    </div>
  );
};
