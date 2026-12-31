// Run with node --trace-gc benchmark/emitter.mjs to inspect collections.
import console from "node:console";
import { performance } from "node:perf_hooks";
import { Emitter, on } from "../src/index.ts";

let sum = 0;
function listen(value) {
  sum = (sum + value) | 0;
}

async function measure(name, iterations, run) {
  await run(iterations / 10);
  console.log(name);
  const samples = [];
  for (let i = 0; i < 5; i++) {
    const start = performance.now();
    await run(iterations);
    samples.push((performance.now() - start) * 1e6 / iterations);
  }
  samples.sort((a, b) => a - b);
  console.log(`Median: ${samples[2].toFixed(1)} ns/op`);
}

for (const count of [1, 2, 8]) {
  const emitter = new Emitter();
  for (let i = 0; i < count; i++) {
    emitter.on("data", listen);
  }
  await measure(`emit with ${count} listener(s)`, 1_000_000, (iterations) => {
    for (let i = 0; i < iterations; i++) {
      emitter.emit("data", i);
    }
  });
}

const emitter = new Emitter();
emitter.on("data", listen).on("data", listen);
const extra = () => {};
await measure("add/remove third listener", 500_000, (iterations) => {
  for (let i = 0; i < iterations; i++) {
    emitter.on("data", extra).off("data", extra);
  }
});

await measure("async burst", 30_000, async(iterations) => {
  const source = new Emitter();
  const events = on(source, "data");
  const first = events.next();
  for (let i = 0; i < iterations; i++) {
    source.emit("data", i);
  }
  listen((await first).value[0]);
  for (let i = 1; i < iterations; i++) {
    listen((await events.next()).value[0]);
  }
  await events.return();
});
console.log("Checksum", sum);
