import { expect, test } from "bun:test";
import type { RealPaths } from "../../src/real-paths.ts";
import { OmpWorkplace } from "../../src/omp-workplace.ts";
import { EnvironmentStub } from "../helpers/environment-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { omp, realPaths } = makeSUT({ environment: undefined, realPaths: undefined });

  expect(omp.messages).toEqual([]);
  expect(realPaths.messages).toEqual([]);
});

test("the path is the real path of the working folder", () => {
  const { sut, realPaths } = makeSUT({ environment: {}, realPaths: "/real/work", folder: "/link/work" });

  expect(sut.path()).toBe("/real/work");
  expect(realPaths.messages).toEqual(["realPath /link/work"]);
});
test("the session is the session id", () => {
  const { sut } = makeSUT({ environment: {}, realPaths: "/real", session: "abc-123" });

  expect(sut.sessionId()).toBe("abc-123");
});

test("the profile is the OMP_PROFILE variable", () => {
  const { sut } = makeSUT({ environment: { OMP_PROFILE: "work" }, realPaths: "/real" });

  expect(sut.profile()).toBe("work");
});

test("an unset profile is absent", () => {
  const { sut } = makeSUT({ environment: {}, realPaths: "/real" });

  expect(sut.profile()).toBeUndefined();
});

test("an empty profile is absent", () => {
  const { sut } = makeSUT({ environment: { OMP_PROFILE: "" }, realPaths: "/real" });

  expect(sut.profile()).toBeUndefined();
});

class OmpSpy {
  readonly messages: string[] = [];

  constructor(
    private readonly folder: string,
    private readonly session: string,
  ) {}

  context = () => {
    this.messages.push("context");
    return { cwd: this.folder, sessionManager: { getSessionId: () => this.session } };
  };
}

class RealPathsSpy implements RealPaths {
  readonly messages: string[] = [];

  constructor(private readonly real: string | undefined) {}

  realPath(path: string): string {
    this.messages.push(`realPath ${path}`);
    if (this.real === undefined) throw new Error("the real paths were asked");
    return this.real;
  }
}

type Fixture = {
  environment?: Record<string, string> | undefined;
  realPaths?: string | undefined;
  folder?: string;
  session?: string;
};

function makeSUT(fixture: Fixture = { environment: {}, realPaths: "/real" }) {
  const omp = new OmpSpy(fixture.folder ?? "/link", fixture.session ?? "session-1");
  const realPaths = new RealPathsSpy(fixture.realPaths);
  const environment = new EnvironmentStub(fixture.environment);
  const sut = new OmpWorkplace(omp.context, environment, realPaths);
  trackForMemoryLeaks(sut, "OmpWorkplace");
  trackForMemoryLeaks(omp, "OmpSpy");
  trackForMemoryLeaks(realPaths, "RealPathsSpy");
  trackForMemoryLeaks(environment, "EnvironmentStub");
  return { sut, omp, realPaths };
}
