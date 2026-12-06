import { describe, expect, it } from "vitest"
import { addProject } from "../model/mutate"
import { emptyStore } from "../model/types"
import { loadStore, mergeStore, saveStore, UNREADABLE_STORE, UNSAVED_STORE } from "./persistence"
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

  it("keeps a project the writer never loaded", () => {
    const base = addProject(emptyStore(), { name: "Ada", directory: "/home/ada" }, "a").store
    const stored = addProject(base, { name: "Bea", directory: "/home/bea" }, "b").store
    const next = addProject(base, { name: "Cy", directory: "/home/cy" }, "c").store
    const merged = mergeStore(base, stored, next)
    expect(merged.projects.map((project) => project.id)).toEqual(["a", "b", "c"])
  })

  it("keeps a trailing newline the writer typed", () => {
    const base = emptyStore()
    const next = { ...base, globalSettings: { skills: ["review", ""] } }
    expect(mergeStore(base, base, next).globalSettings.skills).toEqual(["review", ""])
  })

  it("keeps a setting the writer did not change", () => {
    const base = addProject(emptyStore(), { name: "Ada", directory: "/home/ada" }, "a").store
    const stored = { ...base, globalSettings: { theme: "paper" } }
    const next = { ...base, globalSettings: { theme: base.globalSettings.theme } }
    expect(mergeStore(base, stored, next).globalSettings.theme).toBe("paper")
  })
})
