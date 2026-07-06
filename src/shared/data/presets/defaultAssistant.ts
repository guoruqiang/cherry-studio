import { DEFAULT_ASSISTANT_SETTINGS } from '@shared/data/types/assistant'

import { NWAFUER_DEFAULT_UNIQUE_MODEL_ID } from './nwafuer'

export const DEFAULT_ASSISTANT_NAME = 'Default Assistant' as const
export const DEFAULT_ASSISTANT_EMOJI = '😀' as const
export const DEFAULT_ASSISTANT_PROMPT = '' as const
export const DEFAULT_ASSISTANT_SEED = {
  name: DEFAULT_ASSISTANT_NAME,
  emoji: DEFAULT_ASSISTANT_EMOJI,
  prompt: DEFAULT_ASSISTANT_PROMPT,
  description: '',
  modelId: NWAFUER_DEFAULT_UNIQUE_MODEL_ID,
  settings: DEFAULT_ASSISTANT_SETTINGS
} as const
