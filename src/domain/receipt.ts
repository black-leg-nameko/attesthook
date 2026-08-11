import { canonicalDigest } from "./canonicalize.js";
import { validateReceipt } from "./schemas.js";
import type { Receipt } from "./types.js";

export function configDigest(config: unknown): string {
  return canonicalDigest(config);
}

export function receiptDigest(receipt: Receipt): string {
  const copy = structuredClone(receipt);
  copy.integrity.receiptDigest = "";
  const { receiptDigest: _, ...integrity } = copy.integrity;
  return canonicalDigest({ ...copy, integrity });
}

export function sealReceipt(receipt: Receipt): Receipt {
  receipt.integrity.receiptDigest = receiptDigest(receipt);
  validateReceipt(receipt);
  return receipt;
}

export function verifyReceiptIntegrity(value: unknown): Receipt {
  const receipt = validateReceipt(value);
  if (receipt.integrity.receiptDigest !== receiptDigest(receipt))
    throw new Error("Receipt digest mismatch");
  const derivedPassed =
    receipt.execution.exitCode === 0 &&
    receipt.execution.signal === null &&
    !receipt.execution.timedOut &&
    receipt.git.startTree === receipt.git.endTree &&
    !receipt.git.changedDuringRun;
  if ((receipt.result === "passed") !== derivedPassed)
    throw new Error("Receipt result contradicts execution evidence");
  return receipt;
}
