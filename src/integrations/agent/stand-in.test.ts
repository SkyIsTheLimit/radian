import { describe, expect, it } from "vitest"
import { streamStandIn } from "./stand-in"

const immediate = async () => {}

describe("local stand-in", () => {
  it("streams trace steps and a local reply", async () => {
    const events = []
    for await (const event of streamStandIn({
      prompt: "Hello",
      modelLabel: "Claude Sonnet",
      kind: "reply",
      signal: new AbortController().signal,
      runKey: "r",
      wait: immediate,
    })) {
      events.push(event)
    }
    const steps = events.filter((event) => event.type === "step")
    expect(steps.map((event) => event.step.status)).toEqual([
      "running",
      "complete",
      "running",
      "complete",
      "running",
      "complete",
    ])
    expect(steps.map((event) => event.step.title)).toContain("Checked the local stand-in")
    const text = events
      .filter((event) => event.type === "text")
      .map((event) => event.text)
      .join("")
    expect(text).toContain("No tailnet agent is connected.")
    expect(text).toContain("Hello")
    expect(text).toContain("Claude Sonnet")
  })

  it("adds a steer step and then stops when aborted", async () => {
    const controller = new AbortController()
    const events = []
    let waits = 0
    for await (const event of streamStandIn({
      prompt: "Be brief",
      modelLabel: "GPT",
      kind: "steer",
      signal: controller.signal,
      runKey: "s",
      wait: async () => {
        waits += 1
        if (waits === 1) controller.abort()
      },
    })) {
      events.push(event)
    }
    expect(events).toEqual([
      { type: "step", step: { id: "s-steer", title: "Steering this run", status: "running" } },
    ])
  })
})
