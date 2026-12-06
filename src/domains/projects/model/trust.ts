import { parentDirectory } from "./paths"
import type { ProjectTrustDefault, TrustMap } from "./types"

export type TrustStatus = "trusted" | "declined" | "undecided"

export type TrustResolution = {
  trusted: boolean
  status: TrustStatus
  source: "saved" | "default"
  matchedPath: string | null
  defaultProjectTrust: ProjectTrustDefault
}

export function resolveTrust(
  directory: string,
  trust: TrustMap,
  fallback: ProjectTrustDefault,
): TrustResolution {
  const saved = nearestDecision(directory, trust)
  if (saved) return savedResolution(saved.path, saved.decision, fallback)
  return defaultResolution(fallback)
}

function nearestDecision(
  directory: string,
  trust: TrustMap,
): { path: string; decision: boolean } | null {
  let current: string | null = directory
  while (current) {
    const decision = decisionAt(trust, current)
    if (decision !== null) return { path: current, decision }
    current = parentDirectory(current)
  }
  return null
}

function decisionAt(trust: TrustMap, directory: string): boolean | null {
  if (!Object.prototype.hasOwnProperty.call(trust, directory)) return null
  const decision = trust[directory]
  if (decision === true || decision === false) return decision
  return null
}

function savedResolution(
  path: string,
  decision: boolean,
  fallback: ProjectTrustDefault,
): TrustResolution {
  return {
    trusted: decision,
    status: decision ? "trusted" : "declined",
    source: "saved",
    matchedPath: path,
    defaultProjectTrust: fallback,
  }
}

export function describeTrust(resolution: TrustResolution, directory: string): string {
  if (resolution.source === "saved" && resolution.matchedPath && resolution.matchedPath !== directory) {
    const decision = resolution.trusted ? "trusts" : "does not trust"
    return `Pi ${decision} this folder because of the saved decision on ${resolution.matchedPath}.`
  }
  if (resolution.source === "saved") {
    return resolution.trusted ? "This folder is trusted." : "This folder is not trusted."
  }
  if (resolution.status === "undecided") {
    return "No saved decision. Pi would ask before loading project resources, so Radian leaves them unloaded."
  }
  if (resolution.defaultProjectTrust === "always") {
    return "No saved decision. The user fallback is always, so project resources load."
  }
  return "No saved decision. The user fallback is never, so project resources stay unloaded."
}

function defaultResolution(fallback: ProjectTrustDefault): TrustResolution {
  if (fallback === "always") {
    return {
      trusted: true,
      status: "trusted",
      source: "default",
      matchedPath: null,
      defaultProjectTrust: fallback,
    }
  }
  if (fallback === "never") {
    return {
      trusted: false,
      status: "declined",
      source: "default",
      matchedPath: null,
      defaultProjectTrust: fallback,
    }
  }
  return {
    trusted: false,
    status: "undecided",
    source: "default",
    matchedPath: null,
    defaultProjectTrust: fallback,
  }
}
