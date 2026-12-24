import { getT } from '@gitroom/react/translation/get.translation.service.backend';

export const dynamic = 'force-dynamic';
import { ReactNode } from 'react';
import loadDynamic from 'next/dynamic';
import { AttributionComponent } from '@gitroom/frontend/components/auth/attribution.component';
import { LogoTextComponent } from '@gitroom/frontend/components/ui/logo-text.component';
import { SourceCodeComponent } from '@gitroom/frontend/components/layout/source.code.component';
import { MantineWrapper } from '@gitroom/react/helpers/mantine.wrapper';
import { Toaster } from '@gitroom/react/toaster/toaster';
const ReturnUrlComponent = loadDynamic(() => import('./return.url.component'));
export default async function AuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  const t = await getT();

  return (
    <MantineWrapper>
      <Toaster />
      <div className="bg-newBgColor flex flex-1 flex-col items-center gap-[24px] px-[16px] py-[40px] min-h-screen w-screen text-newTextColor">
        <ReturnUrlComponent />
        <AttributionComponent />
        <LogoTextComponent />
        <div className="text-[16px] text-textItemBlur text-center">
          {t('write_it_once', 'Write it once.')}{' '}
          {t('post_it_everywhere', 'Post it everywhere.')}
        </div>
        <div className="w-full max-w-[460px] p-[32px] mobile:p-[20px] flex rounded-[14px] bg-newBgColorInner border border-newTableBorder shadow-card">
          {children}
        </div>
        <div className="flex items-center gap-[12px] text-[12px] text-textItemBlur">
          <div>{t('made_by_zen_commerce', 'Made by Zen Commerce')}</div>
          <SourceCodeComponent />
        </div>
      </div>
    </MantineWrapper>
  );
}
