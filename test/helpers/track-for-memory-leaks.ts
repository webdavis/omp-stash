import { afterEach, expect } from "bun:test";
import { generateHeapSnapshotForDebugging } from "bun:jsc";

// Bun's type definitions leave this function out.
declare module "bun:jsc" {
  function generateHeapSnapshotForDebugging(): Bun.HeapSnapshot & { roots: number[]; labels: string[] };
}

const tracked: { name: string; ref: WeakRef<object> }[] = [];

export function trackForMemoryLeaks(instance: object, name: string): void {
  tracked.push({ name, ref: new WeakRef(instance) });
}

afterEach(async () => {
  await Bun.sleep(0);
  Bun.gc(true);
  const survivors = tracked.flatMap(({ name, ref }) => {
    const instance = ref.deref();
    return instance ? [{ name, instance }] : [];
  });
  tracked.length = 0;
  const held = survivors.length ? heldByTheProgram(survivors.map(({ instance }) => instance)) : [];
  expect(survivors.filter((_, index) => held[index]).map(({ name }) => name)).toEqual([]);
});

// Bun scans the native stack conservatively, and its compiler and exception handling hold objects for a while, so an
// object nothing holds can outlive a collection. Only an object a root of the program reaches through the heap leaked.
const ENGINE_ROOTS = new Set([
  "ConservativeScan",
  "JITWorkList",
  "JITStubRoutines",
  "CodeBlocks",
  "VMExceptions",
  "Debugger",
]);
const NODE_FIELDS = 7;
const PROBE = "leakProbe";

function heldByTheProgram(instances: object[]): boolean[] {
  const probe = Object.fromEntries(instances.map((instance, index) => [`${PROBE}${index}`, instance]));
  const { nodes, nodeClassNames, edges, edgeTypes, edgeNames, roots, labels } = generateHeapSnapshotForDebugging();
  const className = new Map<number, string>();
  for (let i = 0; i < nodes.length; i += NODE_FIELDS) className.set(nodes[i], nodeClassNames[nodes[i + 2]]);
  const parents = new Map<number, number[]>();
  const probed = new Map<string, number>();
  for (let i = 0; i < edges.length; i += 4) {
    const [from, to, type, name] = [edges[i], edges[i + 1], edgeTypes[edges[i + 2]], edgeNames[edges[i + 3]]];
    if (type === "Property" && name.startsWith(PROBE)) probed.set(name, to);
    else if (className.get(from) !== "WeakRef") (parents.get(to) ?? parents.set(to, []).get(to)!).push(from);
  }
  const programRoots = new Set<number>();
  for (let i = 0; i < roots.length; i += 3) if (!ENGINE_ROOTS.has(labels[roots[i + 1]])) programRoots.add(roots[i]);
  return Object.keys(probe).map((key) => {
    const start = probed.get(key);
    if (start === undefined) return true;
    const seen = new Set([start]);
    const queue = [start];
    for (const node of queue) {
      if (programRoots.has(node)) return true;
      for (const parent of parents.get(node) ?? []) if (!seen.has(parent)) (seen.add(parent), queue.push(parent));
    }
    return false;
  });
}
