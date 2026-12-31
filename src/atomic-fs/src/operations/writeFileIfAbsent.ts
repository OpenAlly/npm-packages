// Import Internal Dependencies
import { exclusiveCommit } from "./common/commit.ts";
import { stageAndCommit } from "./common/stage.ts";
import type {
  AtomicData,
  WriteFileAtomicOptions
} from "../types.ts";

const kDefaults = { commit: exclusiveCommit };

export function writeFileIfAbsent(
  target: string,
  data: AtomicData,
  options: WriteFileAtomicOptions | undefined = undefined
): Promise<boolean> {
  return stageAndCommit(
    target,
    data,
    options === undefined ? kDefaults : { ...options, commit: exclusiveCommit }
  );
}
