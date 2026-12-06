import { describe, expect, it } from "vitest"
import {
  appendText,
  applyStep,
  beginTurn,
  completeMessage,
  initialSession,
  modelLabel,
  NEW_SESSION_TITLE,
  promoteFollowUp,
  queueFollowUp,
  selectModel,
  stopMessage,
  streamingAssistant,
} from "./session"

describe("session", () => {
  it("names the session from the first prompt and keeps later prompts from renaming it", () => {
    const started = beginTurn(initialSession(), { userId: "u1", assistantId: "a1" }, "  Trace the login\nmore")
    expect(started.title).toBe("Trace the login")
    const again = beginTurn(started, { userId: "u2", assistantId: "a2" }, "A different title")
    expect(again.title).toBe("Trace the login")
    expect(beginTurn(initialSession(), { userId: "u", assistantId: "a" }, "x".repeat(60)).title).toHaveLength(49)
  })

  it("queues follow ups and promotes the oldest one", () => {
    let session = beginTurn(initialSession(), { userId: "u1", assistantId: "a1" }, "First")
    session = queueFollowUp(session, "u2", "Later one")
    session = queueFollowUp(session, "u3", "Later two")
    const promoted = promoteFollowUp(session, "a2")
    expect(promoted?.text).toBe("Later one")
    const users = promoted?.session.messages.filter((message) => message.role === "user")
    expect(users?.map((message) => message.queued)).toEqual([false, false, true])
    expect(streamingAssistant(promoted?.session ?? session)?.id).toBe("a2")
  })

  it("replaces a trace step, appends text, and stop leaves the queue", () => {
    let session = beginTurn(initialSession(), { userId: "u1", assistantId: "a1" }, "Hello")
    session = applyStep(session, "a1", { id: "s1", title: "Reading the prompt", status: "running" })
    session = applyStep(session, "a1", { id: "s1", title: "Read the prompt", status: "complete" })
    session = appendText(session, "a1", "Hi")
    session = queueFollowUp(session, "u2", "Next")
    session = stopMessage(session, "a1")
    const assistant = session.messages.find((message) => message.role === "assistant")
    expect(assistant).toMatchObject({ text: "Hi", status: "stopped", steps: [{ id: "s1", status: "complete" }] })
    expect(promoteFollowUp(session, "a3")?.text).toBe("Next")
    expect(completeMessage(session, "a1").messages.find((message) => message.id === "a1")).toMatchObject({
      status: "stopped",
    })
  })

  it("updates the shown model and ignores an unknown one", () => {
    const session = initialSession()
    expect(modelLabel(session)).toBe("Claude Sonnet")
    expect(session.title).toBe(NEW_SESSION_TITLE)
    const next = selectModel(session, "google", "gemini-flash")
    expect(modelLabel(next)).toBe("Gemini Flash")
    expect(selectModel(next, "google", "missing")).toBe(next)
  })
})
