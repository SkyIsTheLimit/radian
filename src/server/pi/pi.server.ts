import { readFile } from 'node:fs/promises'
import { basename, dirname, extname, isAbsolute, join, relative, sep } from 'node:path'
import {
  createAgentSession, DefaultPackageManager, getAgentDir, hasTrustRequiringProjectResources, ModelRuntime,
  ProjectTrustStore, SessionManager, SettingsManager,
} from '@earendil-works/pi-coding-agent'
import type { AgentSession, CreateModelRuntimeOptions } from '@earendil-works/pi-coding-agent'

const liveSessions = new Map<string, AgentSession>()

export function getLivePiSession(id: string) {
  return liveSessions.get(id)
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

async function initPiSession(sessionManager: SessionManager, model?: { provider: string; modelId: string }): Promise<AgentSession> {
  const cwd = sessionManager.getCwd()
  const agentDir = getAgentDir()
  const settingsManager = SettingsManager.create(cwd, agentDir, { projectTrusted: false })
  // Browser sessions cannot answer Pi's startup trust prompt. Honor decisions already saved by Pi.
  const trusted = new ProjectTrustStore(agentDir).get(cwd)
    ?? (!hasTrustRequiringProjectResources(cwd) || settingsManager.getDefaultProjectTrust() === 'always')
  settingsManager.setProjectTrusted(trusted)
  const { session } = await createAgentSession({ cwd, settingsManager, sessionManager })
  if (model) {
    try {
      await selectPiModel(session, model.provider, model.modelId)
    } catch (error) {
      session.dispose()
      throw error
    }
  }
  liveSessions.set(session.sessionId, session)
  return session
}


export async function inspectPiResources(folderPath?: string) {
  const agentDir = getAgentDir()
  const cwd = folderPath ?? agentDir
  // This resolver enumerates candidates only. It cannot grant trust, import extensions, or install missing packages.
  const settingsManager = SettingsManager.create(cwd, agentDir, { projectTrusted: !!folderPath })
  const resources = await new DefaultPackageManager({ cwd, agentDir, settingsManager })
    .resolve(() => Promise.resolve('skip'))

  const loaders = [...liveSessions.values()]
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
  return modelCatalog(session.modelRuntime, modelOptions(session), session.model)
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
