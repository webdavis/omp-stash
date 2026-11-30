import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";

export class OmpCommandRunner {
  constructor(private readonly exec: ExtensionAPI["exec"]) {}
}
