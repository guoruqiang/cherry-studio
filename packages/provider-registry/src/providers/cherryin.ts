import { defineProvider } from './types'

export default defineProvider({
  id: 'cherryin',
  name: 'NWAFUER',
  defaultChatEndpoint: 'openai-chat-completions',
  endpointConfigs: {
    'anthropic-messages': {
      adapterFamily: 'cherryin',
      baseUrl: 'https://api.nwafu-ai.cn'
    },
    'openai-chat-completions': {
      adapterFamily: 'cherryin',
      baseUrl: 'https://api.nwafu-ai.cn'
    },
    'google-generate-content': {
      adapterFamily: 'cherryin',
      baseUrl: 'https://api.nwafu-ai.cn'
    }
  },
  metadata: {
    website: {
      apiKey: 'https://gpt.nwafu-ai.cn/console/token',
      docs: 'https://gpt.nwafu-ai.cn',
      models: 'https://gpt.nwafu-ai.cn/pricing',
      official: 'https://gpt.nwafu-ai.cn'
    }
  },
  overrides: [{ modelId: 'deepseek-chat' }]
})
