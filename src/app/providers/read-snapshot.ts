import { loadStore } from "@/domains/projects/actions/persistence"
import { emptyStore } from "@/domains/projects/model/types"
import type { Snapshot } from "./projects-context"

export function readSnapshot(): Snapshot {
  if (typeof localStorage === "undefined") {
    return { store: emptyStore(), error: null, blocked: false }
  }
  const loaded = loadStore(localStorage)
  if (!loaded.ok) return { store: emptyStore(), error: loaded.error, blocked: true }
  return { store: loaded.store, error: null, blocked: false }
}
