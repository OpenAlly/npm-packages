// CONSTANTS
const kDotSegment = /(?:^|\/)\.{1,2}(?:\/|$)/;

/**
 * Collapses `.`, `..` and empty segments of a relative POSIX path without
 * touching the filesystem. Leading `..` segments that cannot be collapsed are
 * kept, so callers can detect an escape. A trailing slash is preserved.
 */
export function normalizePosix(
  relative: string
): string {
  if (
    relative !== "" &&
    !relative.startsWith("/") &&
    !relative.includes("//") &&
    !kDotSegment.test(relative)
  ) {
    return relative;
  }

  const segments: string[] = [];
  for (const segment of relative.split("/")) {
    if (
      segment === "" ||
      segment === "."
    ) {
      continue;
    }

    if (
      segment === ".." &&
      segments.length > 0 &&
      segments.at(-1) !== ".."
    ) {
      segments.pop();

      continue;
    }

    segments.push(segment);
  }

  const joined = segments.join("/");
  if (joined === "") {
    return relative.endsWith("/")
      ? "./"
      : ".";
  }

  return relative.endsWith("/")
    ? `${joined}/`
    : joined;
}
