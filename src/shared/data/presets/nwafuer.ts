import { createUniqueModelId } from '@shared/data/types/model'

export const NWAFUER_PROVIDER_ID = 'cherryin' as const
export const NWAFUER_PROVIDER_NAME = 'NWAFUER' as const
export const NWAFUER_DEFAULT_MODEL_ID = 'deepseek-chat' as const
export const NWAFUER_DEFAULT_MODEL_NAME = 'DeepSeek Chat' as const
export const NWAFUER_DEFAULT_MODEL_GROUP = 'DeepSeek' as const
export const NWAFUER_API_BASE_URL = 'https://api.nwafu-ai.cn' as const
export const NWAFUER_WEBSITE_URL = 'https://gpt.nwafu-ai.cn' as const
export const NWAFUER_DEFAULT_UNIQUE_MODEL_ID = createUniqueModelId(NWAFUER_PROVIDER_ID, NWAFUER_DEFAULT_MODEL_ID)
