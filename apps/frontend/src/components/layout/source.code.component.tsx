'use client';

import { useT } from '@gitroom/react/translation/get.transation.service.client';

// The AGPL licence asks us to offer the code to everyone who uses the app
export const SourceCodeComponent = () => {
  const t = useT();
  return (
    <a
      href="https://github.com/lukeashwood/postiz-app"
      target="_blank"
      className="text-[12px] underline hover:font-bold"
    >
      {t('source_code', 'Source code')}
    </a>
  );
};
