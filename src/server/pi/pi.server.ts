import { basename, dirname, extname, isAbsolute, join, relative, sep } from 'node:path'
import {
  buildSessionProjection, createAgentSessionFromServices, createAgentSessionRuntime,
  createAgentSessionServices, DefaultPackageManager, getAgentDir, hasTrustRequiringProjectResources, ModelRuntime,
  migrateSessionEntries, parseSessionEntries,
  ProjectTrustStore, SessionManager, SettingsManager,
} from '@earendil-works/pi-coding-agent'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import type { AgentSession, AgentSessionRuntime, CreateAgentSessionRuntimeFactory, CreateModelRuntimeOptions, SessionEntry } from '@earendil-works/pi-coding-agent'

const liveSessions = new Map<string, AgentSessionRuntime>()

export function getLivePiSession(id: string) {
  return liveSessions.get(id)?.session
}

export function discoverPiSessions(folderPath: string) {
  return SessionManager.list(folderPath)
}

export function newPiSession(folderPath: string, model?: { provider: string; modelId: string }) {
  return initPiSession(SessionManager.create(folderPath), model)
}

export function resumePiSession(file: string, folderPath: string) {
  const manager = SessionManager.open(file)
  if (manager.getCwd() !== folderPath) throw new Error('The saved session belongs to a different folder.')
  return initPiSession(manager)
}

export async function readPiBranchState(file: string, id: string, cwd: string) {
  // SessionManager.open may repair a truncated tail. Inspection must not write.
  const entries = parseSessionEntries(await readFile(file, 'utf8'))
  migrateSessionEntries(entries)
  const [header, ...history] = entries
  if (header?.type !== 'session' || header.id !== id || header.cwd !== cwd) {
    throw new Error('The saved session has changed.')
  }
  const sessionEntries = history.filter((entry) => entry.type !== 'session')
  return { entries: sessionEntries, leafId: sessionEntries.at(-1)?.id ?? null }
}

export function getPiBranchState(session: AgentSession) {
  return { entries: session.sessionManager.getEntries(), leafId: session.sessionManager.getLeafId() }
}

export function projectPiBranch(entries: SessionEntry[], leafId: string | null) {
  const items = buildSessionProjection(entries, leafId).entries.flatMap(({ sourceEntry, messages }) =>
    messages.filter((message) => message.role !== 'system').map((message) => ({ entryId: sourceEntry.id, message })),
  )
  return {
    messagesJson: JSON.stringify(items.map(({ message }) => message)),
    messageEntryIds: items.map(({ entryId }) => entryId),
  }
}

export function getPiConversationEntry(entries: SessionEntry[], entryId: string) {
  const entry = entries.find((candidate) => candidate.id === entryId)
  if (entry?.type !== 'message' || (entry.message.role !== 'user' && entry.message.role !== 'assistant')) {
    throw new Error('Conversation entry not found.')
  }
  return entry
}

export async function forkPiSession(source: AgentSession, entryId: string) {
  const entry = getPiConversationEntry(source.sessionManager.getEntries(), entryId)
  if (entry.message.role !== 'user') throw new Error('Only a user prompt can be forked.')
  const sourceId = source.sessionId
  const runtime = liveSessions.get(sourceId)
  if (!runtime || runtime.session !== source) throw new Error('The active session has changed.')

  // Native Pi fork settles and replaces the source runtime. Its saved file
  // remains discoverable under the original ID; the replacement has a new ID.
  const result = await runtime.fork(entryId, { position: 'before' })
  if (result.cancelled) return { cancelled: true as const }
  const session = runtime.session
  return {
    cancelled: false as const,
    session,
    draft: result.selectedText ?? '',
    isPersisted: Boolean(session.sessionFile && existsSync(session.sessionFile)),
  }
}

const createRuntime: CreateAgentSessionRuntimeFactory = async ({ cwd, agentDir, sessionManager, sessionStartEvent }) => {
  const settingsManager = SettingsManager.create(cwd, agentDir, { projectTrusted: false })
  // Browser sessions cannot answer Pi's startup trust prompt. Honor decisions already saved by Pi.
  const trusted = new ProjectTrustStore(agentDir).get(cwd)
    ?? (!hasTrustRequiringProjectResources(cwd) || settingsManager.getDefaultProjectTrust() === 'always')
  settingsManager.setProjectTrusted(trusted)
  const services = await createAgentSessionServices({ cwd, agentDir, settingsManager })
  const created = await createAgentSessionFromServices({ services, sessionManager, sessionStartEvent })
  return { ...created, services, diagnostics: services.diagnostics }
}

async function initPiSession(sessionManager: SessionManager, model?: { provider: string; modelId: string }): Promise<AgentSession> {
  const runtime = await createAgentSessionRuntime(createRuntime, {
    cwd: sessionManager.getCwd(), agentDir: getAgentDir(), sessionManager,
  })
  runtime.setBeforeSessionInvalidate(() => {
    liveSessions.delete(runtime.session.sessionId)
  })
  async function bindSession(session: AgentSession) {
    // The first prompt binds the run-scoped input bridge before emitting session_start.
    liveSessions.set(session.sessionId, runtime)
  }
  runtime.setRebindSession(bindSession)
  await bindSession(runtime.session)
  if (model) {
    try {
      await selectPiModel(runtime.session, model.provider, model.modelId)
    } catch (error) {
      liveSessions.delete(runtime.session.sessionId)
      runtime.session.dispose()
      throw error
    }
  }
  return runtime.session
}

export async function inspectPiResources(folderPath?: string) {
  const agentDir = getAgentDir()
  const cwd = folderPath ?? agentDir
  // This resolver enumerates candidates only. It cannot grant trust, import extensions, or install missing packages.
  const settingsManager = SettingsManager.create(cwd, agentDir, { projectTrusted: !!folderPath })
  const resources = await new DefaultPackageManager({ cwd, agentDir, settingsManager })
    .resolve(() => Promise.resolve('skip'))

  const loaders = [...liveSessions.values()]
    .map(runtime => runtime.session)
    .filter((session) => session.sessionManager.getCwd() === folderPath)
    .map((session) => session.resourceLoader)
  const loadedExtensions = new Set(loaders.flatMap((loader) =>
    loader.getExtensions().extensions.flatMap(({ path, resolvedPath }) => [path, resolvedPath])))
  const loadedSkills = new Map(loaders.flatMap((loader) =>
    loader.getSkills().skills.map((skill) => [skill.filePath, skill] as const)))
  const loadedPrompts = new Map(loaders.flatMap((loader) =>
    loader.getPrompts().prompts.map((prompt) => [prompt.filePath, prompt] as const)))

  function describe(kind: 'skills' | 'prompts' | 'extensions') {
    return resources[kind].flatMap(({ path, metadata }) => {
      if (metadata.scope === 'temporary') return []
      const scope = metadata.scope === 'project' ? 'project' as const : 'global' as const
      const skill = kind === 'skills' ? loadedSkills.get(path) : undefined
      const prompt = kind === 'prompts' ? loadedPrompts.get(path) : undefined
      const loaded = Boolean(skill || prompt || (kind === 'extensions' && loadedExtensions.has(path)))
      const name = skill?.name ?? prompt?.name ?? (kind === 'skills' && basename(path) === 'SKILL.md'
        ? basename(dirname(path))
        : basename(path, extname(path)))
      const relativePath = relative(scope === 'project' ? cwd : agentDir, path)
      const displayPath = !isAbsolute(path) ? basename(path)
        : relativePath === '..' || relativePath.startsWith('..' + sep) || isAbsolute(relativePath)
          ? basename(path)
          : relativePath
      return [{
        name, scope, path: displayPath, status: loaded ? 'loaded' as const : 'configured' as const,
        // Pi may derive a prompt description from its private body, so expose skill descriptions only.
        ...(skill?.description && { description: skill.description }),
      }]
    }).sort((left, right) => {
      if (left.scope !== right.scope) return left.scope === 'project' ? -1 : 1
      return left.name.localeCompare(right.name)
    })
  }
  return { skills: describe('skills'), prompts: describe('prompts'), extensions: describe('extensions') }
}

function modelOptions(session: AgentSession) {
  const available = session.modelRuntime.getAvailableSnapshot()
  const current = session.model
  return current && !available.some(({ provider, id }) => provider === current.provider && id === current.id)
    ? [...available, current]
    : available
}

function modelCatalog(runtime: ModelRuntime, models: ReturnType<ModelRuntime['getAvailableSnapshot']>,
  current?: { provider: string; id: string },
) {
  return {
    models: models.map(({ provider, id, name }) => ({
      provider, id, name, providerLabel: runtime.getProvider(provider)?.name ?? provider,
    })),
    current: current ? { provider: current.provider, id: current.id } : null,
  }
}

type CredentialStore = NonNullable<CreateModelRuntimeOptions['credentials']>
type Credential = NonNullable<Awaited<ReturnType<CredentialStore['read']>>>

async function readOnlyPiCredentials(agentDir: string): Promise<CredentialStore> {
  const content = await readFile(join(agentDir, 'auth.json'), 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return '{}'
    throw new Error('Could not read Pi credential metadata.')
  })
  let credentials: Map<string, Credential>
  try {
    credentials = new Map(Object.entries<Credential>(JSON.parse(content.replace(/^\uFEFF/, '')))
      .filter(([, entry]) => entry?.type === 'api_key' || entry?.type === 'oauth'))
  } catch {
    throw new Error('Could not read Pi credential metadata.')
  }
  return {
    read: (providerId) => Promise.resolve(credentials.get(providerId)),
    list: () => Promise.resolve([...credentials].map(([providerId, credential]) => ({ providerId, type: credential.type }))),
    modify: () => Promise.reject(new Error('Global model inspection is read-only.')),
    delete: () => Promise.reject(new Error('Global model inspection is read-only.')),
  }
}

export async function listGlobalPiModels() {
  const agentDir = getAgentDir()
  const settings = SettingsManager.create(agentDir, agentDir, { projectTrusted: false })
  const runtime = await ModelRuntime.create({
    allowModelNetwork: false,
    credentials: await readOnlyPiCredentials(agentDir),
  })
  const models = runtime.getAvailableSnapshot()
  const current = models.find((model) => model.provider === settings.getDefaultProvider() && model.id === settings.getDefaultModel())
  return modelCatalog(runtime, models, current)
}

export function listPiModels(session: AgentSession) {
  return {
    ...modelCatalog(session.modelRuntime, modelOptions(session), session.model),
    thinking: session.model ? {
      current: session.thinkingLevel,
      available: session.getAvailableThinkingLevels(),
    } : null,
  }
}

export function selectPiThinkingLevel(session: AgentSession, requested: string) {
  const level = session.model && session.getAvailableThinkingLevels().find((value) => value === requested)
  if (level === undefined) throw new Error('This thinking level is not available for the selected model.')
  session.setThinkingLevel(level)
  return listPiModels(session)
}

export async function selectPiModel(session: AgentSession, provider: string, modelId: string) {
  if (session.model?.provider === provider && session.model.id === modelId) return listPiModels(session)
  const model = session.modelRuntime.getAvailableSnapshot()
    .find((candidate) => candidate.provider === provider && candidate.id === modelId)
  if (!model) throw new Error('This model is not available in Pi.')
  try {
    await session.setModel(model)
  } catch {
    throw new Error('Pi could not switch to this model.')
  }
  return listPiModels(session)
}
