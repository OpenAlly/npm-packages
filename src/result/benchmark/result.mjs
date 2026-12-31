import console from "node:console";
import { performance } from "node:perf_hooks";
import { Err, Ok, combine, combineWithAllErrors } from "../src/index.ts";

const successes = Array.from({ length: 1_000 }, (_, i) => Ok(i));
const mixed = [Err("first"), ...successes, Err("last")];

function measure(name, operation, iterations = 10_000) {
  const samples = [];
  let checksum = 0;
  for (let round = 0; round < 8; round++) {
    const start = performance.now();
    for (let i = 0; i < iterations; i++) {
      checksum += operation(i);
    }
    if (round > 0) {
      samples.push((performance.now() - start) * 1e6 / iterations);
    }
  }
  samples.sort((a, b) => a - b);
  console.log(`${name}: ${Math.round(samples[3])} ns/op (checksum ${checksum})`);
}

measure("Err handled", (i) => Err(i).unwrapOrElse((value) => value));
measure("Err with stack", (i) => Err(i).stack.length);
measure("combine successes", () => combine(successes).val.length);
measure("combine first error", () => Number(combine(mixed).err), 100_000);
measure("combineWithAllErrors successes", () => combineWithAllErrors(successes).val.length);
measure("combineWithAllErrors mixed", () => combineWithAllErrors(mixed).val.length);
