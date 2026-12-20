// CONSTANTS
const kWellKnown = ".well-known";
const kWellKnownPrefix = `${kWellKnown}/`;

/**
 * Exempts a leading `.well-known` segment (RFC 8615).
 */
export function isDotfilePath(
  path: string
): boolean {
  const hiddenRoot = path.startsWith(".") &&
    path !== kWellKnown &&
    !path.startsWith(kWellKnownPrefix);

  return hiddenRoot || path.includes("/.");
}
