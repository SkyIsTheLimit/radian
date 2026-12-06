import { describe, expect, it, vi } from "vitest"
import { AGENT_DIRECTORY, emptyStore } from "./types"
import {
  addProject,
  forgetTrust,
  removeProject,
  saveGlobalSettings,
  saveInstruction,
  saveProjectSettings,
  setTrust,
  trustParent,
} from "./mutate"
import { resolveInstructions } from "./instructions"
import { loadedResources } from "./resources"
import { globalTrustDefault, precedenceRows } from "./settings"
import { resolveTrust } from "./trust"
import { normalizeDirectory, projectPiDirectory } from "./paths"
import { formToSettings, settingsToForm } from "./settings-form"

const projectDir = "/home/ada/radian"

function withProject() {
  return addProject(emptyStore(), { name: "Radian", directory: projectDir }, "p1").store
}

describe("projects", () => {
  it("creates project and instruction IDs without randomUUID", () => {
    vi.stubGlobal("crypto", { getRandomValues: crypto.getRandomValues.bind(crypto) })
    try {
      const project = addProject(emptyStore(), { name: "Radian", directory: projectDir })
      const id = project.store.selectedProjectId
      const instruction = saveInstruction(project.store, {
        scope: "user",
        directory: AGENT_DIRECTORY,
        name: "AGENTS.md",
        content: "local",
      })
      const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      expect(project.error).toBeNull()
      expect(instruction.error).toBeNull()
      expect(id).toMatch(uuidV4)
      expect(instruction.store.instructions[0]?.id).toMatch(uuidV4)
      expect(instruction.store.instructions[0]?.id).not.toBe(id)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it("rejects a relative directory and a duplicate, then selects the new project", () => {
    const relative = addProject(emptyStore(), { name: "Nope", directory: "radian" })
    expect(relative.error).toMatch(/absolute directory/)
    expect(addProject(emptyStore(), { name: "Root", directory: "/" }).error).toBeNull()
    expect(normalizeDirectory("/")).toBe("/")
    expect(normalizeDirectory("///")).toBe("/")
    const added = addProject(emptyStore(), { name: "", directory: `${projectDir}/` }, "p1")
    expect(added.error).toBeNull()
    expect(added.store.projects[0]).toMatchObject({ id: "p1", name: "radian", directory: projectDir })
    expect(added.store.selectedProjectId).toBe("p1")
    const duplicate = addProject(added.store, { name: "Again", directory: projectDir })
    expect(duplicate.error).toMatch(/already a project/)
  })

  it("removes project settings and instructions and keeps the trust decision", () => {
    let store = withProject()
    store = setTrust(store, projectDir, true).store
    store = saveProjectSettings(store, "p1", { theme: "ink" }).store
    store = saveInstruction(
      store,
      { scope: "project", projectId: "p1", directory: projectDir, name: "AGENTS.md", content: "local" },
      "i1",
    ).store
    store = saveInstruction(
      store,
      { scope: "user", directory: AGENT_DIRECTORY, name: "AGENTS.md", content: "user" },
      "i2",
    ).store
    const removed = removeProject(store, "p1")
    expect(removed.error).toBeNull()
    expect(removed.store.projects).toHaveLength(0)
    expect(removed.store.selectedProjectId).toBeNull()
    expect(removed.store.projectSettings).toEqual({})
    expect(removed.store.instructions.map((file) => file.id)).toEqual(["i2"])
    expect(removed.store.trust[projectDir]).toBe(true)
  })
})

describe("trust and settings precedence", () => {
  it("uses the closest saved decision and skips null", () => {
    const trust = { "/home": true, "/home/ada": null, [projectDir]: false }
    const resolution = resolveTrust(projectDir, trust, "always")
    expect(resolution).toMatchObject({ trusted: false, source: "saved", matchedPath: projectDir })
  })

  it("keeps project settings stored but not effective until the folder is trusted", () => {
    let store = withProject()
    store = saveGlobalSettings(store, { theme: "paper", compaction: { enabled: true, reserveTokens: 16384 } }).store
    store = saveProjectSettings(store, "p1", { theme: "ink", compaction: { reserveTokens: 1000 }, skills: ["review"] }).store
    const blocked = precedenceRows(store.globalSettings, store.projectSettings.p1, false, true)
    const theme = blocked.find((row) => row.id === "theme")
    expect(theme).toMatchObject({ effectiveDisplay: "paper", source: "global", blocked: true })
    const reserve = blocked.find((row) => row.id === "compaction.reserveTokens")
    expect(reserve).toMatchObject({ effectiveDisplay: "16384", blocked: true })
    const trusted = precedenceRows(store.globalSettings, store.projectSettings.p1, true, true)
    expect(trusted.find((row) => row.id === "theme")?.source).toBe("project")
    expect(trusted.find((row) => row.id === "compaction.enabled")).toMatchObject({
      effectiveDisplay: "On",
      source: "global",
    })
    expect(trusted.find((row) => row.id === "compaction.reserveTokens")?.effectiveDisplay).toBe("1000")
    expect(trusted.find((row) => row.id === "skills")).toMatchObject({ source: "project", effectiveDisplay: "review" })
  })

  it("ignores defaultProjectTrust on a project and follows the user fallback", () => {
    const rejected = saveProjectSettings(withProject(), "p1", { defaultProjectTrust: "always" })
    expect(rejected.error).toMatch(/user settings/)
    const store = saveGlobalSettings(emptyStore(), { defaultProjectTrust: "always" }).store
    expect(resolveTrust(projectDir, {}, globalTrustDefault(store.globalSettings)).status).toBe("trusted")
    expect(resolveTrust(projectDir, {}, "ask").status).toBe("undecided")
    expect(resolveTrust(projectDir, {}, "never").status).toBe("declined")
  })

  it("trusts the parent and forgets the more specific decision", () => {
    const store = setTrust(withProject(), projectDir, false).store
    const parented = trustParent(store, projectDir)
    expect(parented.store.trust["/home/ada"]).toBe(true)
    expect(parented.store.trust[projectDir]).toBeUndefined()
    expect(resolveTrust(projectDir, parented.store.trust, "ask").matchedPath).toBe("/home/ada")
    const forgotten = forgetTrust(setTrust(store, "/home/ada", true).store, "/home/ada")
    expect(forgotten.store.trust["/home/ada"]).toBeUndefined()
  })
})

describe("instructions and loaded resources", () => {
  it("lets an override replace only the same directory, even when the project is not trusted", () => {
    let store = withProject()
    store = saveInstruction(
      store,
      { scope: "user", directory: AGENT_DIRECTORY, name: "AGENTS.md", content: "user" },
      "user",
    ).store
    store = saveInstruction(
      store,
      { scope: "project", projectId: "p1", directory: "/home/ada", name: "AGENTS.md", content: "parent" },
      "parent",
    ).store
    store = saveInstruction(
      store,
      { scope: "project", projectId: "p1", directory: projectDir, name: "AGENTS.md", content: "project" },
      "project",
    ).store
    store = saveInstruction(
      store,
      { scope: "project", projectId: "p1", directory: projectDir, name: "AGENTS.override.md", content: "override" },
      "override",
    ).store
    store = saveInstruction(
      store,
      { scope: "project", projectId: "p1", directory: projectPiDirectory(projectDir), name: "SYSTEM.md", content: "sys" },
      "system",
    ).store
    const project = store.projects[0]
    if (!project) throw new Error("missing project")
    const hits = resolveInstructions(store.instructions, project, false)
    expect(hits.filter((hit) => hit.status === "loaded").map((hit) => hit.file.id)).toEqual(["user", "parent", "override"])
    expect(hits.find((hit) => hit.file.id === "project")?.status).toBe("replaced")
    expect(hits.find((hit) => hit.file.id === "system")?.status).toBe("skipped")
    const loaded = loadedResources(store, project)
    expect(loaded.find((item) => item.id === "loaded:override")?.status).toBe("loaded")
    expect(loaded.find((item) => item.id === "skipped:system")?.reason).toMatch(/trusted/)
  })

  it("rejects a duplicate instruction and a context file outside the project parents", () => {
    const store = withProject()
    const saved = saveInstruction(
      store,
      { scope: "project", projectId: "p1", directory: projectDir, name: "CLAUDE.md", content: "" },
      "c1",
    )
    const duplicate = saveInstruction(saved.store, {
      scope: "project",
      projectId: "p1",
      directory: projectDir,
      name: "CLAUDE.md",
      content: "again",
    })
    expect(duplicate.error).toMatch(/already exists/)
    const outside = saveInstruction(store, {
      scope: "project",
      projectId: "p1",
      directory: "/tmp",
      name: "AGENTS.md",
      content: "nope",
    })
    expect(outside.error).toMatch(/parent/)
  })

  it("keeps a trailing newline in a resource list and skips exclusion filters", () => {
    const form = settingsToForm({})
    const parsed = formToSettings({ ...form, skills: "review\n" })
    if (!parsed.ok) throw new Error(parsed.error)
    expect(settingsToForm(parsed.settings).skills).toBe("review\n")
    const store = saveProjectSettings(withProject(), "p1", {
      skills: ["!drafts/**", "-secret", "+review", ""],
    }).store
    const project = store.projects[0]
    if (!project) throw new Error("missing project")
    const paths = loadedResources(store, project).filter((item) => item.kind === "skill").map((item) => item.path)
    expect(paths).toEqual([`${projectPiDirectory(projectDir)}/review`])
  })
})
