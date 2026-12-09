import { kvs } from "@forge/kvs";

const AUDIT_PREFIX = "eazi-delegation-audit#";

export async function saveReassignmentAudit(record) {
  const auditId = `${record.requestId}-${record.issueKey}-${Date.now()}`;

  const auditRecord = {
    auditId,
    ...record,
  };

  await kvs.set(
    `${AUDIT_PREFIX}${auditId}`,
    auditRecord,
    { keyPolicy: "FAIL_IF_EXISTS" }
  );

  return auditRecord;
}