// Import Internal Dependencies
import {
  resolveTemporaryNaming,
  type TemporaryNaming
} from "./naming.ts";
import { renameFileAtomic } from "./operations/renameFileAtomic.ts";
import { writeFileAtomic } from "./operations/writeFileAtomic.ts";
import { writeFileIfAbsent } from "./operations/writeFileIfAbsent.ts";
import type {
  AtomicData,
  RenameFileAtomicOptions,
  WriteFileAtomicOptions
} from "./types.ts";

export type AtomicFileOptions = WriteFileAtomicOptions & RenameFileAtomicOptions;

/**
 * Binds a set of options once, so every write and rename shares the same
 * temporary naming strategy as `isTemporary`.
 */
export class AtomicFile {
  readonly naming: TemporaryNaming;

  #options: AtomicFileOptions;

  constructor(
    options: AtomicFileOptions = {}
  ) {
    this.naming = resolveTemporaryNaming(options.naming);
    this.#options = {
      ...options,
      naming: this.naming
    };
  }

  write(
    target: string,
    data: AtomicData,
    options: WriteFileAtomicOptions = this.#options
  ): Promise<void> {
    return writeFileAtomic(
      target,
      data,
      options === this.#options ? options : { ...this.#options, ...options }
    );
  }

  writeIfAbsent(
    target: string,
    data: AtomicData,
    options: WriteFileAtomicOptions = this.#options
  ): Promise<boolean> {
    return writeFileIfAbsent(
      target,
      data,
      options === this.#options ? options : { ...this.#options, ...options }
    );
  }

  rename(
    from: string,
    to: string,
    options: RenameFileAtomicOptions = this.#options
  ): Promise<boolean> {
    return renameFileAtomic(
      from,
      to,
      options === this.#options ? options : { ...this.#options, ...options }
    );
  }

  isTemporary = (
    basename: string
  ): boolean => this.naming.match(basename);
}
