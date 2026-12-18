import { useLocation, useNavigate, useSearch } from '@tanstack/react-router'
import { ArrowUpRight, BookOpen, Github, type LucideIcon, Play } from 'lucide-react'
import type { FC } from 'react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Badge, Button } from '@cherrystudio/ui'
import AppLogo from '@renderer/assets/images/logo.png'
import { DoctorPopup } from '@renderer/components/doctor'
import LogoAvatar from '@renderer/components/icons/LogoAvatar'
import {
  SettingDivider,
  SettingGroup,
  SettingRow,
  SettingsContentColumn,
  SettingsPageHeader,
  SettingTitle
} from '@renderer/components/SettingsPrimitives'
import { useTheme } from '@renderer/hooks/useTheme'
import { ipcApi } from '@renderer/ipc'
import { openExternalWebsite } from '@renderer/services/website'
import { cn } from '@renderer/utils/style'
import { DOCTOR_OPEN_QUERY_PARAM, type DoctorPanel } from '@shared/utils/doctor'

import { settingsFlatDividerClassName, settingsFlatGroupClassName } from '../settingsStyles'

const APP_LOGO_SIZE = 64

const PROJECT_URL = 'https://github.com/guoruqiang/cherry-studio'
const RELEASES_URL = `${PROJECT_URL}/releases`
const TUTORIAL_URL = 'https://www.douyin.com/user/self?from_tab_name=main&modal_id=7569992777850992826'

const AboutSettings: FC = () => {
  const [version, setVersion] = useState('')
  const { t, i18n } = useTranslation()
  const { theme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()
  const search: Partial<Record<typeof DOCTOR_OPEN_QUERY_PARAM, DoctorPanel>> = useSearch({ strict: false })
  const consumedDoctorPanelRef = useRef<DoctorPanel | undefined>(undefined)

  useEffect(() => {
    const initialPanel = search[DOCTOR_OPEN_QUERY_PARAM]
    if (!initialPanel) {
      consumedDoctorPanelRef.current = undefined
      return
    }
    if (consumedDoctorPanelRef.current === initialPanel) return
    consumedDoctorPanelRef.current = initialPanel

    void navigate({
      to: location.pathname,
      search: (previous: Record<string, unknown>) => {
        const remaining = { ...previous }
        delete remaining[DOCTOR_OPEN_QUERY_PARAM]
        return remaining
      },
      replace: true
    })
    void DoctorPopup.show({ initialPanel, settingsLayout: true })
  }, [location.pathname, navigate, search])

  const onOpenWebsite = (url: string) => {
    void openExternalWebsite(url)
  }

  useEffect(() => {
    void ipcApi.request('app.get_info').then((info) => setVersion(info.version))
  }, [])

  return (
    <SettingsContentColumn theme={theme}>
      <SettingsPageHeader title={t('settings.about.label')} className="sr-only" />
      <SettingGroup theme={theme} variant="plain" className={cn(settingsFlatGroupClassName, 'mt-0 py-2')}>
        <SettingRow className="gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('settings.about.repository')}
              onClick={() => onOpenWebsite(PROJECT_URL)}
              className="relative size-auto shrink-0 rounded-full p-0">
              <span aria-hidden="true">
                <LogoAvatar logo={AppLogo} size={APP_LOGO_SIZE} shape="circle" alt="" />
              </span>
            </Button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2">
                <span className="text-lg leading-6 font-semibold text-foreground">
                  {t('settings.about.nwafuer_name')}
                </span>
                {version && (
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`${t('settings.about.releases.title')} · v${version}`}
                    onClick={() => onOpenWebsite(RELEASES_URL)}
                    className="min-h-8 px-1">
                    <Badge className="rounded-md bg-muted px-1.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                      v{version}
                    </Badge>
                  </Button>
                )}
              </div>
              <p className="text-sm text-muted-foreground">{t('settings.about.description')}</p>
            </div>
          </div>
        </SettingRow>
      </SettingGroup>

      <SettingGroup theme={theme} variant="plain" className={cn(settingsFlatGroupClassName, 'mt-6')}>
        <SettingRow id="setting-about-manual-update" className="scroll-mt-6">
          <SettingTitle role="heading" aria-level={2}>
            {t('settings.about.manual_update')}
          </SettingTitle>
          <Button size="sm" variant="outline" className="ml-auto" onClick={() => onOpenWebsite(RELEASES_URL)}>
            {t('button.download')}
          </Button>
        </SettingRow>
        <SettingDivider className={settingsFlatDividerClassName} />
        <AboutLinkRow
          icon={BookOpen}
          title={t('docs.title')}
          url={i18n.language.startsWith('zh') ? 'https://cherryai.com.cn/docs' : 'https://cherryai.com/docs'}
        />
        <AboutLinkRow icon={Play} title={t('settings.about.video_tutorial')} url={TUTORIAL_URL} />
        <AboutLinkRow icon={Github} title={t('settings.about.repository.title')} url={PROJECT_URL} />
      </SettingGroup>
    </SettingsContentColumn>
  )
}

function AboutLinkRow({ icon: Icon, title, url }: { icon: LucideIcon; title: string; url: string }) {
  return (
    <>
      <Button
        variant="ghost"
        className="min-h-8 w-full cursor-pointer justify-between gap-3 px-0 text-start whitespace-normal hover:bg-transparent focus-visible:bg-transparent"
        onClick={() => void openExternalWebsite(url)}>
        <span className="flex min-w-0 items-center gap-2.5 text-[13.5px] leading-5">
          <Icon aria-hidden="true" className="lucide-custom size-4 text-muted-foreground" />
          {title}
        </span>
        <ArrowUpRight aria-hidden="true" className="lucide-custom size-4 text-muted-foreground" />
      </Button>
      <SettingDivider className={settingsFlatDividerClassName} />
    </>
  )
}

export default AboutSettings
