// Import Node.js Dependencies
import { unlinkSync } from "node:fs";

// Import Internal Dependencies
import type { AtomicFs } from "./fs.ts";

const kTracked = new Set<string>();

let installed = false;

export function track(
  tmpfile: string
): void {
  kTracked.add(tmpfile);
  install();
}

export function untrack(
  tmpfile: string
): void {
  kTracked.delete(tmpfile);
}

export function tracked(): readonly string[] {
  return [...kTracked];
}

function install(): void {
  if (installed) {
    return;
  }
  installed = true;

  process.on("exit", () => {
    for (const tmpfile of kTracked) {
      try {
        unlinkSync(tmpfile);
      }
      catch {
        continue;
      }
    }
    kTracked.clear();
  });
}

export type TemporaryContext = {
  fs: Pick<AtomicFs, "rm">;
  cleanupOnExit: boolean;
};

// A successful commit consumes the temporary name by rename or unlink.
export async function withTemporary(
  context: TemporaryContext,
  tmpfile: string,
  run: (tmpfile: string) => Promise<boolean>
): Promise<boolean> {
  if (context.cleanupOnExit) {
    track(tmpfile);
  }

  let consumed = false;
  try {
    consumed = await run(tmpfile);

    return consumed;
  }
  finally {
    if (context.cleanupOnExit) {
      untrack(tmpfile);
    }
    if (!consumed) {
      await context.fs.rm(
        tmpfile,
        { force: true }
      ).catch(() => void 0);
    }
  }
}
