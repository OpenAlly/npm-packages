// Import Node.js Dependencies
import { Buffer } from "node:buffer";
import console from "node:console";
import { ServerResponse } from "node:http";
import { performance } from "node:perf_hooks";

// Import Internal Dependencies
import { bytesEntry, servo } from "../src/index.ts";

// CONSTANTS
const kBody = Buffer.alloc(1024);
const kMtime = new Date();
const kIterations = 10_000;

const handler = servo({
  async lookup(path) {
    return path === "missing.js" ? null : bytesEntry(kBody, { mtime: kMtime });
  }
}, {
  precompressed: { brotli: true, gzip: true },
  maxAge: 3600,
  extensions: []
});

// Exercise Node's header implementation without a socket or network I/O.
function request(req, status) {
  return new Promise((resolve, reject) => {
    const res = new ServerResponse(req);
    res.end = () => {
      if (res.statusCode !== status) {
        reject(new Error(`Expected ${status}, received ${res.statusCode}`));
      }
      else {
        resolve();
      }
    };
    handler(req, res);
  });
}

async function measure(req, status) {
  const start = performance.now();
  for (let index = 0; index < kIterations; index++) {
    await request(req, status);
  }

  return (performance.now() - start) * 1000 / kIterations;
}

const url = "/assets/scripts/app.min.js";
const scenarios = [
  ["GET", { method: "GET", url, headers: {} }, 200],
  ["HEAD", { method: "HEAD", url, headers: {} }, 200],
  ["Range", { method: "GET", url, headers: { range: "bytes=0-63" } }, 206],
  ["Fresh", { method: "GET", url, headers: { "if-none-match": "*" } }, 304],
  ["Compressed", { method: "GET", url, headers: { "accept-encoding": "gzip, br" } }, 200],
  ["Miss", { method: "GET", url: "/missing.js", headers: {} }, 404]
];

for (const [name, req, status] of scenarios) {
  await measure(req, status);
  const samples = [];
  for (let index = 0; index < 7; index++) {
    samples.push(await measure(req, status));
  }
  samples.sort((left, right) => left - right);
  console.log(`${name.padEnd(12)} ${samples[3].toFixed(2)} µs/request (median)`);
}
