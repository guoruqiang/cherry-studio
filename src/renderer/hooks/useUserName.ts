import { usePreference } from '@data/hooks/usePreference'
import { getDefaultValue } from '@shared/data/preference/preferenceUtils'

export function useUserName() {
  const [name, setName] = usePreference('app.user.name')
  const fallback = getDefaultValue('app.user.name')
  return [name?.trim() || fallback, (value: string) => setName(value.trim() || fallback)] as const
}
