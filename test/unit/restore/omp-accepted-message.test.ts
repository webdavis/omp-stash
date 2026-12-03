import { expect, test } from "bun:test";
import type { MessageStartEvent } from "@oh-my-pi/pi-coding-agent";
import { acceptedMessageOf } from "../../../src/restore/omp-accepted-message.ts";

const eventOf = (message: Record<string, unknown>) => ({ message }) as unknown as MessageStartEvent;

test("a message keeps its role", () => {
  expect(acceptedMessageOf(eventOf({ role: "assistant" })).role).toBe("assistant");
});

test("a message without attribution is not from the agent", () => {
  expect(acceptedMessageOf(eventOf({ role: "user" }))).toEqual({ role: "user", fromAgent: false });
});

test("a message attributed to the agent is from the agent", () => {
  expect(acceptedMessageOf(eventOf({ role: "user", attribution: "agent" }))).toEqual({
    role: "user",
    fromAgent: true,
  });
});

test("a message attributed to the user is not from the agent", () => {
  expect(acceptedMessageOf(eventOf({ role: "user", attribution: "user" }))).toEqual({
    role: "user",
    fromAgent: false,
  });
});
