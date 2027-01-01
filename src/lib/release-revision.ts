// git archive substitutes the exact commit for CLI uploads. Direct Git builds
// may receive Railway or explicit, CI-proven release metadata. Never expose arbitrary text.
const archiveRevision = "$Format:%H$";

export function releaseRevision(): string | null {
  return resolveRevision(archiveRevision, process.env.RAILWAY_GIT_COMMIT_SHA, process.env.RELEASE_REVISION);
}

export function resolveRevision(archive: string, railway?: string, release?: string): string | null {
  const valid = (revision?: string): revision is string => Boolean(revision && /^[a-f0-9]{40}$/i.test(revision));
  if (!archive.startsWith("$")) return valid(archive) ? archive : null;
  if (valid(railway)) return railway;
  return valid(release) ? release : null;
}
