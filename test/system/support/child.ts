import { openStack } from "./stack.ts";

const GIVE_UP_AFTER_ATTEMPTS = 100_000;
const [mode, databasePath, label, otherLabel, atLeast] = process.argv.slice(2);

if (mode === "open") {
  const { database } = openStack(databasePath);
  database.dataVersion();
  database.close();
  console.log("opened");
} else if (mode === "migrate") {
  const { database } = openStack(databasePath);
  const [{ user_version: version }] = database.all<{ user_version: number }>("PRAGMA user_version") as [
    { user_version: number },
  ];
  database.close();
  console.log(version);
} else if (mode === "stash") {
  const { writer, reader, database } = openStack(databasePath);
  const otherWriterHasEnough = () => reader.count({ kind: "path", path: otherLabel }) >= Number(atLeast);
  let stashed = 0;
  let failed = 0;
  while (stashed + failed < GIVE_UP_AFTER_ATTEMPTS && (stashed < Number(atLeast) || !otherWriterHasEnough())) {
    if ("failed" in writer.add({ text: `${label}-${stashed}`, origin: { path: label } })) failed += 1;
    else stashed += 1;
  }
  database.close();
  console.log(JSON.stringify({ stashed, failed }));
}
