import { ENDPOINT_TYPE } from '@cherrystudio/provider-registry'
import { preferenceTable } from '@data/db/schemas/preference'
import type { InsertUserModelRow } from '@data/db/schemas/userModel'
import { userModelTable } from '@data/db/schemas/userModel'
import type { InsertUserProviderRow } from '@data/db/schemas/userProvider'
import { providerService } from '@data/services/ProviderService'
import { insertManyWithOrderKey } from '@data/services/utils/orderKey'
import { loggerService } from '@logger'
import {
  NWAFUER_API_BASE_URL,
  NWAFUER_DEFAULT_MODEL_GROUP,
  NWAFUER_DEFAULT_MODEL_ID,
  NWAFUER_DEFAULT_MODEL_NAME,
  NWAFUER_DEFAULT_UNIQUE_MODEL_ID,
  NWAFUER_PROVIDER_ID,
  NWAFUER_PROVIDER_NAME
} from '@shared/data/presets/nwafuer'
import type { ModelCapability } from '@shared/data/types/model'
import { and, eq } from 'drizzle-orm'

import type { DbType, ISeeder } from '../../types'
import { hashObject } from '../hashObject'

const logger = loggerService.withContext('NwafuerDefaultModelSeeder')

const DEFAULT_MODEL_PREFERENCE_SCOPE = 'default' as const
export const DEFAULT_MODEL_PREFERENCE_KEYS = [
  'chat.default_model_id',
  'topic.naming.model_id',
  'feature.quick_assistant.model_id',
  'feature.translate.model_id'
] as const

type TxLike = Pick<DbType, 'select' | 'insert' | 'update'>
type NwafuerProviderRow = Omit<InsertUserProviderRow, 'orderKey'>
type NwafuerDefaultModelRow = Omit<InsertUserModelRow, 'orderKey'>
type DefaultModelPreferenceRow = {
  scope: typeof DEFAULT_MODEL_PREFERENCE_SCOPE
  key: (typeof DEFAULT_MODEL_PREFERENCE_KEYS)[number]
  value: typeof NWAFUER_DEFAULT_UNIQUE_MODEL_ID
}

function createNwafuerProviderRow(): NwafuerProviderRow {
  return {
    providerId: NWAFUER_PROVIDER_ID,
    presetProviderId: NWAFUER_PROVIDER_ID,
    name: NWAFUER_PROVIDER_NAME,
    endpointConfigs: {
      [ENDPOINT_TYPE.ANTHROPIC_MESSAGES]: {
        adapterFamily: 'cherryin',
        baseUrl: NWAFUER_API_BASE_URL
      },
      [ENDPOINT_TYPE.OPENAI_CHAT_COMPLETIONS]: {
        adapterFamily: 'cherryin',
        baseUrl: NWAFUER_API_BASE_URL
      },
      [ENDPOINT_TYPE.GOOGLE_GENERATE_CONTENT]: {
        adapterFamily: 'cherryin',
        baseUrl: NWAFUER_API_BASE_URL
      }
    },
    defaultChatEndpoint: ENDPOINT_TYPE.OPENAI_CHAT_COMPLETIONS,
    authConfig: null,
    apiFeatures: null,
    providerSettings: null,
    isEnabled: true
  }
}

function createNwafuerDefaultModelRow(): NwafuerDefaultModelRow {
  return {
    id: NWAFUER_DEFAULT_UNIQUE_MODEL_ID,
    providerId: NWAFUER_PROVIDER_ID,
    modelId: NWAFUER_DEFAULT_MODEL_ID,
    presetModelId: NWAFUER_DEFAULT_MODEL_ID,
    name: NWAFUER_DEFAULT_MODEL_NAME,
    description: null,
    group: NWAFUER_DEFAULT_MODEL_GROUP,
    capabilities: [] as ModelCapability[],
    inputModalities: null,
    outputModalities: null,
    endpointTypes: null,
    customEndpointUrl: null,
    contextWindow: null,
    maxInputTokens: null,
    maxOutputTokens: null,
    supportsStreaming: true,
    reasoning: null,
    parameters: null,
    pricing: null,
    isEnabled: true,
    isHidden: false,
    isDeprecated: false,
    notes: null,
    userOverrides: null
  }
}

// Exported for v1->v2 migration reuse; make private when migration support is dropped.
export function ensureNwafuerDefaultProviderAndModelTx(tx: TxLike): void {
  const insertedProviderCount = providerService.batchUpsertTx(tx, [createNwafuerProviderRow()])
  if (insertedProviderCount > 0) {
    logger.warn('Self-healed missing NWAFUER default provider', { providerId: NWAFUER_PROVIDER_ID })
  }

  const [existing] = tx
    .select({ id: userModelTable.id })
    .from(userModelTable)
    .where(eq(userModelTable.id, NWAFUER_DEFAULT_UNIQUE_MODEL_ID))
    .limit(1)
    .all()

  if (existing) return

  logger.warn('Self-healed missing NWAFUER default model', { modelId: NWAFUER_DEFAULT_UNIQUE_MODEL_ID })
  insertManyWithOrderKey(tx, userModelTable, [createNwafuerDefaultModelRow()], {
    pkColumn: userModelTable.id,
    scope: eq(userModelTable.providerId, NWAFUER_PROVIDER_ID)
  })
}

function createDefaultModelPreferenceRows(): DefaultModelPreferenceRow[] {
  return DEFAULT_MODEL_PREFERENCE_KEYS.map((key) => ({
    scope: DEFAULT_MODEL_PREFERENCE_SCOPE,
    key,
    value: NWAFUER_DEFAULT_UNIQUE_MODEL_ID
  }))
}

function ensureDefaultModelPreferencesTx(tx: TxLike): void {
  for (const { scope, key, value } of createDefaultModelPreferenceRows()) {
    const [existing] = tx
      .select({ value: preferenceTable.value })
      .from(preferenceTable)
      .where(and(eq(preferenceTable.scope, scope), eq(preferenceTable.key, key)))
      .limit(1)
      .all()

    if (!existing) {
      logger.warn('Self-healed missing default model preference', { key, value })
      tx.insert(preferenceTable)
        .values({
          scope,
          key,
          value
        })
        .run()
    }
  }
}

function ensureNwafuerDefaultModelSetupTx(tx: TxLike): void {
  ensureNwafuerDefaultProviderAndModelTx(tx)
  ensureDefaultModelPreferencesTx(tx)
}

export class NwafuerDefaultModelSeeder implements ISeeder {
  readonly name = 'nwafuerDefaultModel'
  readonly description = 'Ensure NWAFUER default provider, model, and default model preferences'
  readonly version: string

  constructor() {
    this.version = hashObject({
      provider: createNwafuerProviderRow(),
      model: createNwafuerDefaultModelRow(),
      preferences: createDefaultModelPreferenceRows()
    })
  }

  run(db: DbType): void {
    db.transaction((tx) => ensureNwafuerDefaultModelSetupTx(tx))
  }
}
