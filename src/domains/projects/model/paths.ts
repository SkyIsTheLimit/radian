export function normalizeDirectory(input: string): string | null {
  const trimmed = input.trim().replace(/\/+$/, "")
  if (trimmed === "" || trimmed === "/") return trimmed === "/" ? "/" : null
  if (trimmed === "~") return "~"
  if (trimmed.startsWith("~/") || trimmed.startsWith("/")) return trimmed
  return null
}

export function parentDirectory(directory: string): string | null {
  if (directory === "/" || directory === "~") return null
  if (directory.startsWith("~/")) return homeParent(directory.slice(2))
  const slash = directory.lastIndexOf("/")
  if (slash <= 0) return "/"
  return directory.slice(0, slash)
}

export function basename(directory: string): string {
  if (directory === "/" || directory === "~") return directory
  return directory.slice(directory.lastIndexOf("/") + 1)
}

export function ancestorsInclusive(directory: string): string[] {
  const chain: string[] = []
  let current: string | null = directory
  while (current) {
    chain.push(current)
    current = parentDirectory(current)
  }
  return chain.reverse()
}

export function isAncestorOrSelf(ancestor: string, directory: string): boolean {
  return ancestorsInclusive(directory).includes(ancestor)
}

export function projectPiDirectory(directory: string): string {
  return directory === "/" ? "/.pi" : `${directory}/.pi`
}

export function withoutKey<T>(record: Record<string, T>, key: string): Record<string, T> {
  return Object.fromEntries(Object.entries(record).filter(([entry]) => entry !== key))
}

function homeParent(rest: string): string {
  const slash = rest.lastIndexOf("/")
  if (slash === -1) return "~"
  const parent = rest.slice(0, slash)
  return parent === "" ? "~" : `~/${parent}`
}
