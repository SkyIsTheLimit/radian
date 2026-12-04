import { readSnapshot } from "./read-snapshot"
import type { Snapshot } from "./projects-context"

export const initialSnapshot: Snapshot = readSnapshot()
