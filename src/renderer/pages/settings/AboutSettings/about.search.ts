import type { SettingsSearchEntry } from '../settingsSearch/types'

export const route = '/settings/about'

export const entries: SettingsSearchEntry[] = [
  {
    anchorId: 'manual-update',
    titleKey: 'settings.about.manual_update',
    groupKey: 'settings.about.label',
    aliases: ['update', '更新']
  }
]
