import { Badge, Button, Divider } from '@cherrystudio/ui'
import AppLogo from '@renderer/assets/images/logo.png'
import LogoAvatar from '@renderer/components/icons/LogoAvatar'
import {
  SettingGroup,
  SettingRow,
  SettingRowTitle,
  SettingsContentColumn,
  SettingTitle
} from '@renderer/components/SettingsPrimitives'
import { useTheme } from '@renderer/hooks/useTheme'
import { APP_NAME } from '@shared/utils/constants'
import { Github, Rss } from 'lucide-react'
import type { FC, ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

const FORK_GITHUB_URL = 'https://github.com/guoruqiang/cherry-studio'
const FORK_RELEASES_URL = 'https://github.com/guoruqiang/cherry-studio/releases'

const AboutSettings: FC = () => {
  const [version, setVersion] = useState('')
  const { t } = useTranslation()
  const { theme } = useTheme()

  const onOpenWebsite = (url: string) => {
    void window.api.openWebsite(url)
  }

  const onManualUpdate = () => {
    window.toast.info(t('settings.about.manualUpdateTip'))
    onOpenWebsite(FORK_RELEASES_URL)
  }

  useEffect(() => {
    void (async () => {
      const appInfo = await window.api.getAppInfo()
      setVersion(appInfo.version)
    })()
  }, [])

  return (
    <SettingsContentColumn theme={theme}>
      <SettingGroup theme={theme}>
        <SettingTitle className="gap-2">
          <span className="font-semibold text-[15px]">{t('settings.about.title')}</span>
          <button
            type="button"
            onClick={() => onOpenWebsite(FORK_GITHUB_URL)}
            className="inline-flex items-center justify-center rounded-md p-1 text-foreground transition-colors hover:bg-muted">
            <Github className="size-5" />
          </button>
        </SettingTitle>

        <Divider className="my-1.5" />

        <div className="flex flex-wrap items-center justify-between gap-3 py-1">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button type="button" onClick={() => onOpenWebsite(FORK_GITHUB_URL)} className="relative cursor-pointer">
              <LogoAvatar logo={AppLogo} size={72} className="rounded-full" />
            </button>

            <div className="flex min-h-18 flex-col items-start justify-center">
              <div className="mb-1 font-bold text-foreground text-lg">{APP_NAME}</div>
              <div className="text-foreground-secondary text-sm">{t('settings.about.description')}</div>
              <button type="button" onClick={() => onOpenWebsite(FORK_RELEASES_URL)} className="mt-1.5">
                <Badge className="cursor-pointer rounded-md border-primary/20 bg-primary/10 px-1.5 py-0 font-medium text-[11px] text-primary leading-4 transition-colors hover:bg-primary/15">
                  v{version}
                </Badge>
              </button>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end">
            <Button size="sm" variant="outline" onClick={onManualUpdate} className="w-fit! min-w-0! shrink-0">
              {t('settings.about.manualUpdate')}
            </Button>
          </div>
        </div>
      </SettingGroup>

      <SettingGroup theme={theme}>
        <AboutActionRow
          icon={<Github className="size-4.5" />}
          title={t('settings.about.github.title')}
          actionLabel={t('settings.about.github.button')}
          onAction={() => onOpenWebsite(FORK_GITHUB_URL)}
        />
        <Divider className="my-3" />
        <AboutActionRow
          icon={<Rss className="size-4.5" />}
          title={t('settings.about.releases.title')}
          actionLabel={t('settings.about.releases.button')}
          onAction={() => onOpenWebsite(FORK_RELEASES_URL)}
        />
      </SettingGroup>
    </SettingsContentColumn>
  )
}

function AboutActionRow({
  actionLabel,
  icon,
  onAction,
  title
}: {
  actionLabel: string
  icon: ReactNode
  onAction: () => void | Promise<void>
  title: string
}) {
  return (
    <SettingRow className="gap-3">
      <SettingRowTitle className="gap-2.5">
        {icon}
        {title}
      </SettingRowTitle>
      <Button size="sm" onClick={() => void onAction()} variant="outline">
        {actionLabel}
      </Button>
    </SettingRow>
  )
}

export default AboutSettings
