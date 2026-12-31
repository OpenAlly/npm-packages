// Import Internal Dependencies
import { replaceCommit } from "./common/commit.ts";
import { stageAndCommit } from "./common/stage.ts";
import type {
  AtomicData,
  WriteFileAtomicOptions
} from "../types.ts";

const kDefaults = { commit: replaceCommit };

export async function writeFileAtomic(
  target: string,
  data: AtomicData,
  options: WriteFileAtomicOptions | undefined = undefined
): Promise<void> {
  await stageAndCommit(
    target,
    data,
    options === undefined ? kDefaults : { ...options, commit: replaceCommit }
  );
}
