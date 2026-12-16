import {
  createAgentSession, getAgentDir, hasTrustRequiringProjectResources,
  ProjectTrustStore, SessionManager, SettingsManager,
} from '@earendil-works/pi-coding-agent'
import type { AgentSession } from '@earendil-works/pi-coding-agent'

const liveSessions = new Map<string, AgentSession>()

export function getLivePiSession(id: string) {
  return liveSessions.get(id)
}

export function discoverPiSessions(folderPath: string) {
  return SessionManager.list(folderPath)
}

export function newPiSession(folderPath: string) {
  return initPiSession(SessionManager.create(folderPath))
}

export function resumePiSession(file: string, folderPath: string) {
  const manager = SessionManager.open(file)
  if (manager.getCwd() !== folderPath) throw new Error('The saved session belongs to a different folder.')
  return initPiSession(manager)
}

async function initPiSession(sessionManager: SessionManager): Promise<AgentSession> {
  const cwd = sessionManager.getCwd()
  const agentDir = getAgentDir()
  const settingsManager = SettingsManager.create(cwd, agentDir, { projectTrusted: false })
  // Browser sessions cannot answer Pi's startup trust prompt. Honor decisions already saved by Pi.
  const trusted = new ProjectTrustStore(agentDir).get(cwd)
    ?? (!hasTrustRequiringProjectResources(cwd) || settingsManager.getDefaultProjectTrust() === 'always')
  settingsManager.setProjectTrusted(trusted)
  const { session } = await createAgentSession({ cwd, settingsManager, sessionManager })
  liveSessions.set(session.sessionId, session)
  return session
}
