import { describe, expect, it } from "vitest"
import { addProject } from "../model/mutate"
import { emptyStore } from "../model/types"
import { loadStore, saveStore, UNREADABLE_STORE, UNSAVED_STORE } from "./persistence"
import type { KeyValueStore } from "./persistence"

function memory(): KeyValueStore & { values: Map<string, string> } {
  const values = new Map<string, string>()
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value)
    },
  }
}

describe("persistence", () => {
  it("round-trips a store and refuses to replace unreadable data", () => {
    const storage = memory()
    const store = addProject(emptyStore(), { name: "Radian", directory: "/home/ada/radian" }, "p1").store
    expect(saveStore(storage, store)).toBeNull()
    const loaded = loadStore(storage)
    expect(loaded).toEqual({ ok: true, store })
    storage.values.set("radian.projects.v1", "{")
    expect(loadStore(storage)).toEqual({ ok: false, error: UNREADABLE_STORE })
    expect(storage.values.get("radian.projects.v1")).toBe("{")
  })

  it("reports a failed write", () => {
    const storage: KeyValueStore = {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota")
      },
    }
    expect(saveStore(storage, emptyStore())).toBe(UNSAVED_STORE)
  })
})
