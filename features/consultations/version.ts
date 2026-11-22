import { versionSchema, type Version } from "./contracts.ts";

// HTTP carries a booking version as a strong entity tag: the version UUID
// in double quotes. The API sends it in ETag and expects it back in If-Match.

export function entityTag(version: string) {
  return `"${version}"`;
}

/** The version inside one strong, quoted entity tag, or null for anything else. */
export function versionFromEntityTag(tag: string | null): Version | null {
  if (tag === null || !tag.startsWith('"') || !tag.endsWith('"')) return null;
  const text = tag.slice(1, -1);
  // The database writes lowercase. An exact match keeps one spelling per version.
  if (text !== text.toLowerCase()) return null;
  const version = versionSchema.safeParse(text);
  return version.success ? version.data : null;
}
