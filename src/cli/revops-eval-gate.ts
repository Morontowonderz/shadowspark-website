import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";

import { buildHubDeltaExport } from "@/lib/revops-eval/pipeline";
import type {
  AtomicClaim,
  AuthenticatedCheckpointExport,
  ConnectorEvidenceItem,
} from "@/lib/revops-eval/types";

interface CliArgs {
  checkpointPath: string;
  evidencePath: string;
  claimsPath?: string;
  outPath?: string;
}

function parseArgs(argv: readonly string[]): CliArgs {
  let checkpointPath = "";
  let evidencePath = "";
  let claimsPath: string | undefined;
  let outPath: string | undefined;

  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    const next = argv[i + 1];
    if (flag === "--checkpoint" && next) {
      checkpointPath = next;
      i += 1;
    } else if (flag === "--evidence" && next) {
      evidencePath = next;
      i += 1;
    } else if (flag === "--claims" && next) {
      claimsPath = next;
      i += 1;
    } else if (flag === "--out" && next) {
      outPath = next;
      i += 1;
    }
  }

  if (!checkpointPath || !evidencePath) {
    throw new Error(
      "Usage: tsx src/cli/revops-eval-gate.ts --checkpoint <checkpoint.json> --evidence <evidence.json> [--claims <claims.json>] [--out <delta.json>]",
    );
  }

  return { checkpointPath, evidencePath, claimsPath, outPath };
}

function readJsonFile<T>(filePath: string): T {
  const absolute = resolve(process.cwd(), filePath);
  return JSON.parse(readFileSync(absolute, "utf8")) as T;
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  const checkpoint = readJsonFile<AuthenticatedCheckpointExport>(
    args.checkpointPath,
  );
  const evidencePayload = readJsonFile<
    ConnectorEvidenceItem[] | { evidence: ConnectorEvidenceItem[]; claims?: AtomicClaim[] }
  >(args.evidencePath);

  const evidence = Array.isArray(evidencePayload)
    ? evidencePayload
    : evidencePayload.evidence;

  const claims: AtomicClaim[] = args.claimsPath
    ? readJsonFile<AtomicClaim[]>(args.claimsPath)
    : !Array.isArray(evidencePayload) && Array.isArray(evidencePayload.claims)
      ? evidencePayload.claims
      : [];

  const result = buildHubDeltaExport({
    checkpoint,
    claims,
    evidence,
  });

  const serialized = `${JSON.stringify(result, null, 2)}\n`;
  if (args.outPath) {
    writeFileSync(resolve(process.cwd(), args.outPath), serialized, "utf8");
  } else {
    process.stdout.write(serialized);
  }

  if (result.eval_gate.verdict.startsWith("REJECTED")) {
    process.exitCode = 1;
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
