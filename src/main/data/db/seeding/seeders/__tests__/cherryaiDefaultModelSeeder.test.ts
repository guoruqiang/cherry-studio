import { setupTestDatabase } from '@test-helpers/db'
import { mockMainLoggerService } from '@test-mocks/MainLoggerService'
import { and, eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it } from 'vitest'

import { assistantTable } from '@data/db/schemas/assistant'
import { preferenceTable } from '@data/db/schemas/preference'
import { userModelTable } from '@data/db/schemas/userModel'
import { userProviderTable } from '@data/db/schemas/userProvider'
import { seeders } from '@data/db/seeding/seederRegistry'
import {
  CherryAiDefaultModelSeeder,
  DEFAULT_MODEL_PREFERENCE_KEYS
} from '@data/db/seeding/seeders/cherryaiDefaultModelSeeder'
import { SeedRunner } from '@data/db/seeding/SeedRunner'
import { generateOrderKeyBetween } from '@data/services/utils/orderKey'
import {
  CHERRY_CLOUD_PROVIDER_ID,
  CHERRYAI_API_BASE_URL,
  CHERRYAI_DEFAULT_MODEL_CONTEXT_WINDOW,
  CHERRYAI_DEFAULT_MODEL_ID,
  CHERRYAI_DEFAULT_UNIQUE_MODEL_ID,
  CHERRYAI_PROVIDER_ID
} from '@shared/data/presets/cherryai'
import { ENDPOINT_TYPE } from '@shared/data/types/model'

describe('CherryAiDefaultModelSeeder', () => {
  const dbh = setupTestDatabase()

  beforeEach(() => {
    mockMainLoggerService.warn.mockClear()
  })

  async function readPreferenceValue(key: string) {
    const [preference] = await dbh.db
      .select()
      .from(preferenceTable)
      .where(and(eq(preferenceTable.scope, 'default'), eq(preferenceTable.key, key)))
      .limit(1)
    return preference?.value
  }

  it('seeds a single NWAFUER chat model for the assistant, quick assistant, translation and topic naming', async () => {
    const defaults = seeders.filter(({ name }) =>
      ['presetProvider', 'cherryaiDefaultModel', 'defaultAssistant', 'preference'].includes(name)
    )
    new SeedRunner(dbh.db).runAll(defaults)

    const provider = dbh.db.select().from(userProviderTable).where(eq(userProviderTable.providerId, 'cherryin')).get()
    expect(provider).toMatchObject({
      name: 'NWAFUER',
      isEnabled: true,
      apiKeys: [],
      defaultChatEndpoint: 'openai-chat-completions',
      endpointConfigs: {
        'openai-chat-completions': { baseUrl: 'https://api.nwafu-ai.cn' },
        'openai-responses': { baseUrl: 'https://api.nwafu-ai.cn' },
        'anthropic-messages': { baseUrl: 'https://api.nwafu-ai.cn' },
        'google-generate-content': { baseUrl: 'https://api.nwafu-ai.cn' }
      }
    })
    expect(
      dbh.db.select().from(userProviderTable).where(eq(userProviderTable.providerId, 'cherryai')).get()
    ).toBeUndefined()
    expect(dbh.db.select().from(userModelTable).all()).toMatchObject([
      { id: 'cherryin::deepseek-chat', isEnabled: true, endpointTypes: ['openai-chat-completions'] }
    ])
    expect(dbh.db.select().from(assistantTable).get()?.modelId).toBe('cherryin::deepseek-chat')
    for (const key of ['chat.default_model_id', 'feature.quick_assistant.model_id', 'feature.translate.model_id']) {
      expect(await readPreferenceValue(key)).toBe('cherryin::deepseek-chat')
    }
  })

  it('keeps the original provider list on an existing installation even with an unused CherryIN row', () => {
    new SeedRunner(dbh.db).runAll(seeders.filter(({ name }) => name === 'presetProvider'))
    new CherryAiDefaultModelSeeder().run(dbh.db)
    expect(
      dbh.db.select().from(userProviderTable).where(eq(userProviderTable.providerId, 'cherryin')).get()
    ).toMatchObject({ name: 'CherryIN', isEnabled: false, endpointConfigs: null })
  })

  it('does not create dangling default references for imported custom models', async () => {
    new SeedRunner(dbh.db).runAll(
      seeders.filter(({ name }) => ['presetProvider', 'cherryaiDefaultModel'].includes(name))
    )
    dbh.db.delete(preferenceTable).run()
    dbh.db.update(userModelTable).set({ id: 'cherryin::custom', modelId: 'custom' }).run()
    new CherryAiDefaultModelSeeder().run(dbh.db)
    expect(await readPreferenceValue('chat.default_model_id')).toBeUndefined()
    expect(dbh.db.select().from(userModelTable).all()).toMatchObject([{ id: 'cherryin::custom' }])
  })

  it.each([
    { apiKeys: [{ id: 'existing', key: 'legacy-key', isEnabled: false }] },
    { endpointConfigs: { 'openai-chat-completions': { baseUrl: 'https://custom.example' } } },
    { name: 'My CherryIN' },
    { isEnabled: true }
  ])('leaves configured CherryIN accounts and preferences intact on upgrade (%o)', async (overrides) => {
    const [existing] = dbh.db
      .insert(userProviderTable)
      .values({
        providerId: 'cherryin',
        presetProviderId: 'cherryin',
        name: 'CherryIN',
        orderKey: 'a0',
        ...overrides
      })
      .returning()
      .all()
    dbh.db.insert(preferenceTable).values({ key: 'feature.translate.model_id', value: 'custom::translate' }).run()

    new CherryAiDefaultModelSeeder().run(dbh.db)

    expect(dbh.db.select().from(userProviderTable).where(eq(userProviderTable.providerId, 'cherryin')).get()).toEqual(
      existing
    )
    expect(dbh.db.select().from(userModelTable).where(eq(userModelTable.providerId, 'cherryin')).all()).toEqual([])
    expect(await readPreferenceValue('feature.translate.model_id')).toBe('custom::translate')
  })

  it('preserves NWAFUER credentials, disabled models and existing preferences on re-run', async () => {
    dbh.db
      .insert(userProviderTable)
      .values({
        providerId: 'cherryin',
        presetProviderId: 'cherryin',
        name: 'CherryIN',
        orderKey: 'a0'
      })
      .run()
    const seed = new CherryAiDefaultModelSeeder()
    seed.run(dbh.db)
    dbh.db
      .update(userProviderTable)
      .set({
        name: 'My NWAFUER',
        apiKeys: [{ id: 'mine', key: 'custom-key', isEnabled: true }]
      })
      .where(eq(userProviderTable.providerId, 'cherryin'))
      .run()
    dbh.db.update(userModelTable).set({ isEnabled: false, name: 'My default' }).run()
    dbh.db
      .update(preferenceTable)
      .set({ value: 'custom::translate' })
      .where(eq(preferenceTable.key, 'feature.translate.model_id'))
      .run()

    seed.run(dbh.db)

    const provider = dbh.db.select().from(userProviderTable).where(eq(userProviderTable.providerId, 'cherryin')).get()
    expect(provider).toMatchObject({ name: 'My NWAFUER', apiKeys: [{ key: 'custom-key' }] })
    expect(dbh.db.select().from(userModelTable).all()).toMatchObject([
      { id: 'cherryin::deepseek-chat', isEnabled: false, name: 'My default' }
    ])
    expect(await readPreferenceValue('feature.translate.model_id')).toBe('custom::translate')
  })

  it('seeds branded CherryAI providers, Qwen model, and missing default model preferences', async () => {
    new CherryAiDefaultModelSeeder().run(dbh.db)

    const [provider] = await dbh.db
      .select()
      .from(userProviderTable)
      .where(eq(userProviderTable.providerId, CHERRYAI_PROVIDER_ID))
      .limit(1)
    const [model] = await dbh.db
      .select()
      .from(userModelTable)
      .where(eq(userModelTable.id, CHERRYAI_DEFAULT_UNIQUE_MODEL_ID))
      .limit(1)
    const [cloudProvider] = await dbh.db
      .select()
      .from(userProviderTable)
      .where(eq(userProviderTable.providerId, CHERRY_CLOUD_PROVIDER_ID))
      .limit(1)

    expect(provider).toMatchObject({
      providerId: CHERRYAI_PROVIDER_ID,
      presetProviderId: CHERRYAI_PROVIDER_ID
    })
    expect(provider?.endpointConfigs?.[ENDPOINT_TYPE.OPENAI_CHAT_COMPLETIONS]?.baseUrl).toBe(CHERRYAI_API_BASE_URL)
    expect(cloudProvider).toMatchObject({
      providerId: CHERRY_CLOUD_PROVIDER_ID,
      presetProviderId: CHERRYAI_PROVIDER_ID,
      defaultChatEndpoint: ENDPOINT_TYPE.ANTHROPIC_MESSAGES
    })
    expect(model).toMatchObject({
      id: CHERRYAI_DEFAULT_UNIQUE_MODEL_ID,
      providerId: CHERRYAI_PROVIDER_ID,
      modelId: CHERRYAI_DEFAULT_MODEL_ID,
      contextWindow: CHERRYAI_DEFAULT_MODEL_CONTEXT_WINDOW
    })
  })

  it('does not overwrite existing non-empty default model preferences', async () => {
    await dbh.db.insert(preferenceTable).values([
      {
        scope: 'default',
        key: 'chat.default_model_id',
        value: 'openai::gpt-4o'
      },
      {
        scope: 'default',
        key: 'feature.quick_assistant.model_id',
        value: 'anthropic::claude-3-haiku'
      },
      {
        scope: 'default',
        key: 'feature.translate.model_id',
        value: 'google::gemini-2.5-flash'
      }
    ])

    new CherryAiDefaultModelSeeder().run(dbh.db)

    expect(await readPreferenceValue('chat.default_model_id')).toBe('openai::gpt-4o')
    expect(await readPreferenceValue('feature.quick_assistant.model_id')).toBe('anthropic::claude-3-haiku')
    expect(await readPreferenceValue('feature.translate.model_id')).toBe('google::gemini-2.5-flash')
  })

  it('preserves existing null default model preferences', async () => {
    await dbh.db.insert(preferenceTable).values(
      DEFAULT_MODEL_PREFERENCE_KEYS.map((key) => ({
        scope: 'default',
        key,
        value: null
      }))
    )

    new CherryAiDefaultModelSeeder().run(dbh.db)

    for (const key of DEFAULT_MODEL_PREFERENCE_KEYS) {
      expect(await readPreferenceValue(key)).toBeNull()
    }
  })

  it('preserves existing empty default model preferences', async () => {
    await dbh.db.insert(preferenceTable).values(
      DEFAULT_MODEL_PREFERENCE_KEYS.map((key) => ({
        scope: 'default',
        key,
        value: ''
      }))
    )

    new CherryAiDefaultModelSeeder().run(dbh.db)

    for (const key of DEFAULT_MODEL_PREFERENCE_KEYS) {
      expect(await readPreferenceValue(key)).toBe('')
    }
  })

  it('preserves an existing CherryAI provider row', async () => {
    await dbh.db.insert(userProviderTable).values({
      providerId: CHERRYAI_PROVIDER_ID,
      presetProviderId: CHERRYAI_PROVIDER_ID,
      name: 'Renamed CherryAI',
      orderKey: generateOrderKeyBetween(null, null)
    })

    new CherryAiDefaultModelSeeder().run(dbh.db)

    const [provider] = await dbh.db
      .select()
      .from(userProviderTable)
      .where(eq(userProviderTable.providerId, CHERRYAI_PROVIDER_ID))
      .limit(1)
    const [model] = await dbh.db
      .select()
      .from(userModelTable)
      .where(eq(userModelTable.id, CHERRYAI_DEFAULT_UNIQUE_MODEL_ID))
      .limit(1)

    expect(provider?.name).toBe('Renamed CherryAI')
    expect(model?.id).toBe(CHERRYAI_DEFAULT_UNIQUE_MODEL_ID)
  })

  it('re-enables disabled managed Cherry providers without touching other providers', async () => {
    const firstKey = generateOrderKeyBetween(null, null)
    const secondKey = generateOrderKeyBetween(firstKey, null)
    const thirdKey = generateOrderKeyBetween(secondKey, null)
    await dbh.db.insert(userProviderTable).values([
      { providerId: CHERRYAI_PROVIDER_ID, name: 'Renamed CherryAI', isEnabled: false, orderKey: firstKey },
      { providerId: CHERRY_CLOUD_PROVIDER_ID, name: 'CherryAI', isEnabled: false, orderKey: secondKey },
      { providerId: 'deepseek', name: 'DeepSeek', isEnabled: false, orderKey: thirdKey }
    ])

    new CherryAiDefaultModelSeeder().run(dbh.db)

    const providers = await dbh.db
      .select({
        providerId: userProviderTable.providerId,
        name: userProviderTable.name,
        isEnabled: userProviderTable.isEnabled
      })
      .from(userProviderTable)
    const byId = new Map(providers.map((provider) => [provider.providerId, provider]))

    expect(byId.get(CHERRYAI_PROVIDER_ID)).toEqual({
      providerId: CHERRYAI_PROVIDER_ID,
      name: 'Renamed CherryAI',
      isEnabled: true
    })
    expect(byId.get(CHERRY_CLOUD_PROVIDER_ID)?.isEnabled).toBe(true)
    expect(byId.get('deepseek')?.isEnabled).toBe(false)
    expect(mockMainLoggerService.warn).toHaveBeenCalledWith('Self-healed disabled managed Cherry providers', {
      providerIds: expect.arrayContaining([CHERRYAI_PROVIDER_ID, CHERRY_CLOUD_PROVIDER_ID])
    })
  })

  async function insertDefaultModel(contextWindow: number | null) {
    new CherryAiDefaultModelSeeder().run(dbh.db)
    await dbh.db
      .update(userModelTable)
      .set({ contextWindow })
      .where(eq(userModelTable.id, CHERRYAI_DEFAULT_UNIQUE_MODEL_ID))
  }

  async function readDefaultModelContextWindow() {
    const [model] = await dbh.db
      .select({ contextWindow: userModelTable.contextWindow })
      .from(userModelTable)
      .where(eq(userModelTable.id, CHERRYAI_DEFAULT_UNIQUE_MODEL_ID))
      .limit(1)
    return model?.contextWindow
  }

  it('backfills the context window on a default model seeded without one', async () => {
    await insertDefaultModel(null)

    new CherryAiDefaultModelSeeder().run(dbh.db)

    expect(await readDefaultModelContextWindow()).toBe(CHERRYAI_DEFAULT_MODEL_CONTEXT_WINDOW)
  })

  it('keeps a context window the user already set on the default model', async () => {
    await insertDefaultModel(32_768)

    new CherryAiDefaultModelSeeder().run(dbh.db)

    expect(await readDefaultModelContextWindow()).toBe(32_768)
  })
})
