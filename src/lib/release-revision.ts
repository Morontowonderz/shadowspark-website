// git archive substitutes the exact commit for CLI uploads. Direct Git builds
// may instead receive Railway's commit metadata. Never expose arbitrary text.
const archiveRevision = "$Format:%H$";

export function releaseRevision(): string | null {
  const revision = archiveRevision.startsWith("$")
    ? process.env.RAILWAY_GIT_COMMIT_SHA
    : archiveRevision;
  return revision && /^[a-f0-9]{40}$/i.test(revision) ? revision : null;
}
