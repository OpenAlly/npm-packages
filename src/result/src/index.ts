// Import Internal Dependencies
import { Ok, OkImpl } from "./class/Ok.class.ts";
import { Err, ErrImpl } from "./class/Err.class.ts";

export { Option, Some } from "./class/Some.class.ts";
export { None } from "./class/None.class.ts";
export { Ok, Err };

export type { Result } from "./types.ts";
import type { Result, CombineResults, CombineResultsWithAllErrors } from "./types.ts";

/**
 * Wrap an operation that may throw an Error (`try-catch` style) into checked exception style
 * @param op The operation function
 */
export function wrap<T, E = unknown>(op: () => T): Result<T, E> {
  try {
    return new OkImpl(op());
  }
  catch (e) {
    return new ErrImpl<E>(e as E);
  }
}

/**
 * Wrap an async operation that may throw an Error (`try-catch` style) into checked exception style
 * @param op The operation function
 */
export async function wrapAsync<T, E = unknown>(
  op: () => Promise<T>
): Promise<Result<T, E>> {
  try {
    const val = await op();

    return new OkImpl(val);
  }
  catch (e) {
    return new ErrImpl<E>(e as E);
  }
}

export function isResult<T = any, E = any>(
  val: unknown
): val is Result<T, E> {
  return val instanceof ErrImpl || val instanceof OkImpl;
}

/**
 * Combine a tuple/array of Results into a single Result.
 * Short-circuits on the first encountered Err.
 */
export function combine<const T extends readonly Result<any, any>[]>(
  results: T
): CombineResults<T> {
  let values: unknown[] | undefined;
  let count = 0;

  for (const result of results) {
    if (result.err) {
      return result;
    }
    // oxlint-disable-next-line unicorn/no-new-array -- Preallocate without initializing each slot.
    values ??= new Array(results.length);
    values[count++] = result.val;
  }

  if (values && count < values.length) {
    values.length = count;
  }

  return Ok(values ?? []) as CombineResults<T>;
}

/**
 * Combine a tuple/array of Results into a single Result, collecting every Err
 * instead of short-circuiting on the first one.
 */
export function combineWithAllErrors<const T extends readonly Result<any, any>[]>(
  results: T
): CombineResultsWithAllErrors<T> {
  let values: unknown[] | undefined;
  let errors: unknown[] | undefined;
  let count = 0;

  for (const result of results) {
    if (result.err) {
      errors ??= [];
      errors.push(result.val);
    }
    else if (!errors) {
      // oxlint-disable-next-line unicorn/no-new-array -- Preallocate without initializing each slot.
      values ??= new Array(results.length);
      values[count++] = result.val;
    }
  }

  if (errors) {
    return Err(errors) as CombineResultsWithAllErrors<T>;
  }
  if (values && count < values.length) {
    values.length = count;
  }

  return Ok(values ?? []) as CombineResultsWithAllErrors<T>;
}
