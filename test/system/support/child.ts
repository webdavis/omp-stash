import { openStack, openWithoutSchema } from "./stack.ts";

const [mode, databasePath, label, count, startAt] = process.argv.slice(2);

if (mode === "open") {
  openWithoutSchema(databasePath).close();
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
  reader.count({ kind: "all" });
  Bun.sleepSync(Math.max(0, Number(startAt) - Date.now()));
  let failures = 0;
  for (let index = 0; index < Number(count); index += 1) {
    if ("failed" in writer.add({ text: `${label}-${index}`, origin: {} })) failures += 1;
  }
  database.close();
  console.log(failures);
}
