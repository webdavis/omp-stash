import type { MessageStartEvent } from "@oh-my-pi/pi-coding-agent";
import type { AcceptedMessage } from "./accepted-message.ts";

export function acceptedMessageOf(event: Pick<MessageStartEvent, "message">): AcceptedMessage {
  return {
    role: event.message.role,
    fromAgent: "attribution" in event.message && event.message.attribution === "agent",
  };
}
