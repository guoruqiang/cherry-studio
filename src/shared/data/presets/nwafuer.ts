import { createUniqueModelId, ENDPOINT_TYPE } from '@shared/data/types/model'
import type { Provider, ProviderWebsites } from '@shared/data/types/provider'
import { SystemProviderIds } from '@shared/utils/systemProviderId'

export const NWAFUER_PROVIDER_ID = SystemProviderIds.cherryin
export const NWAFUER_PROVIDER_NAME = 'NWAFUER'
export const NWAFUER_API_BASE_URL = 'https://api.nwafu-ai.cn'
export const NWAFUER_WEBSITE_URL = 'https://gpt.nwafu-ai.cn'
export const NWAFUER_DEFAULT_MODEL_ID = 'deepseek-chat'
export const NWAFUER_DEFAULT_UNIQUE_MODEL_ID = createUniqueModelId(NWAFUER_PROVIDER_ID, NWAFUER_DEFAULT_MODEL_ID)

export const NWAFUER_WEBSITES = {
  official: NWAFUER_WEBSITE_URL,
  apiKey: `${NWAFUER_WEBSITE_URL}/console/token`,
  billing: `${NWAFUER_WEBSITE_URL}/console/topup`,
  docs: NWAFUER_WEBSITE_URL,
  models: `${NWAFUER_WEBSITE_URL}/pricing`
} satisfies ProviderWebsites

export function isNwafuerApiUrl(baseUrl: string | undefined): boolean {
  if (!baseUrl) return false
  try {
    return new URL(baseUrl).origin === NWAFUER_API_BASE_URL
  } catch {
    return false
  }
}

// The provider ID is shared with CherryIN. Credentials belong to the configured origin.
export function isNwafuerProvider(provider: Pick<Provider, 'id' | 'endpointConfigs'> | null | undefined): boolean {
  return (
    provider?.id === NWAFUER_PROVIDER_ID &&
    isNwafuerApiUrl(provider.endpointConfigs?.[ENDPOINT_TYPE.OPENAI_CHAT_COMPLETIONS]?.baseUrl)
  )
}
