import { constants, PerformanceObserver } from "node:perf_hooks";
import { setImmediate } from "node:timers/promises";

import { AtomicFile } from "../src/index.ts";
import { lockPaths } from "../src/internal/queue.ts";
import { tempWorkspace } from "../test/helpers/tempWorkspace.ts";

const events = [];
const observer = new PerformanceObserver((list) => events.push(...list.getEntries()));
observer.observe({ entryTypes: ["gc"] });

async function measure(name, count, run, concurrency = 1) {
  async function batch() {
    if (concurrency === 1) {
      await run(0);
    }
    else {
      await Promise.all(Array.from({ length: concurrency }, (_, i) => run(i)));
    }
  }

  for (let i = 0; i < Math.min(5000, Math.ceil(count / 10)); i++) {
    await batch();
  }

  global.gc();
  events.length = 0;
  const start = performance.now();
  for (let i = 0; i < count; i++) {
    await batch();
  }
  const end = performance.now();
  // Let Node deliver GC entries queued during the timed section.
  await setImmediate();
  await setImmediate();
  const gc = events.filter((e) => e.startTime >= start && e.startTime < end);
  const minor = gc.filter((e) => e.detail.kind === constants.NODE_PERFORMANCE_GC_MINOR);
  const operations = count * concurrency;

  console.log(JSON.stringify({
    name,
    operations,
    usPerOp: Number(((end - start) * 1000 / operations).toFixed(2)),
    minorGC: minor.length,
    gcMs: Number(gc.reduce((total, e) => total + e.duration, 0).toFixed(2))
  }));
}

await using workspace = await tempWorkspace();
const target = workspace.resolve("target");
const data = Buffer.alloc(Number(process.env.BYTES ?? 1024));
const noop = async() => {};
const handle = { writeFile: noop, close: noop, sync: noop };
const fs = {
  realpath: async(path) => path,
  open: async() => handle,
  stat: async() => ({ mode: 0o600, uid: 0, gid: 0 }),
  chmod: noop, chown: noop, rename: noop, rm: noop
};
const mock = new AtomicFile({ fs });

await measure("lock", 100000, async() => {
  using lock = await lockPaths(fs, [target]);
});
await measure("mock write", 30000, () => mock.write(target, data));

if (!process.argv.includes("--mock-only")) {
  const file = new AtomicFile();
  const paths = Array.from({ length: 8 }, (_, i) => workspace.resolve(String(i)));
  await measure("replace", 100, () => file.write(target, data));
  await measure("replace without sync", 100, () => file.write(target, data, { fsync: false }));
  await measure("existing", 100, () => file.writeIfAbsent(target, data));
  await measure("contended", 20, () => file.write(target, data), 8);
  await measure("independent", 20, (i) => file.write(paths[i], data), 8);
  let from = target;
  let to = workspace.resolve("other");
  await measure("rename", 200, async() => {
    await file.rename(from, to);
    [from, to] = [to, from];
  });
}
observer.disconnect();
