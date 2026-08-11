import {
  Ajv2020,
  type ErrorObject,
  type ValidateFunction,
} from "ajv/dist/2020.js";
import adapterSchema from "../../schemas/adapter-event-v1.schema.json" with { type: "json" };
import claimSchema from "../../schemas/claim-v1.schema.json" with { type: "json" };
import configSchema from "../../schemas/config-v1.schema.json" with { type: "json" };
import receiptSchema from "../../schemas/receipt-v1.schema.json" with { type: "json" };
import type { ClaimEnvelope, Config, Receipt } from "./types.js";

const ajv = new Ajv2020({
  allErrors: true,
  strict: true,
  formats: { "date-time": true },
});
const validators = {
  config: ajv.compile(configSchema) as ValidateFunction<Config>,
  claim: ajv.compile(claimSchema) as ValidateFunction<ClaimEnvelope>,
  receipt: ajv.compile(receiptSchema) as ValidateFunction<Receipt>,
  adapter: ajv.compile(adapterSchema),
};

export class SchemaError extends Error {
  constructor(
    message: string,
    readonly errors: ErrorObject[] | null | undefined,
  ) {
    super(message);
    this.name = "SchemaError";
  }
}

export function validateConfig(value: unknown): Config {
  if (!validators.config(value))
    throw new SchemaError(
      "Invalid attesthook config",
      validators.config.errors,
    );
  const argvBytes = Object.values(value.claims).reduce(
    (total, claim) =>
      total +
      (claim?.argv.reduce((sum, arg) => sum + Buffer.byteLength(arg), 0) ?? 0),
    0,
  );
  if (argvBytes > 32_768)
    throw new SchemaError("Config argv exceeds 32 KiB", null);
  return value;
}

export function validateClaim(value: unknown): ClaimEnvelope {
  if (!validators.claim(value))
    throw new SchemaError("Invalid claim envelope", validators.claim.errors);
  const types = value.claims.map((claim) => claim.type);
  if (new Set(types).size !== types.length)
    throw new SchemaError("Duplicate claim type", null);
  return value;
}

export function validateReceipt(value: unknown): Receipt {
  if (!validators.receipt(value))
    throw new SchemaError("Invalid receipt", validators.receipt.errors);
  return value;
}

export function validateAdapterEvent(value: unknown): Record<string, unknown> {
  if (!validators.adapter(value))
    throw new SchemaError("Invalid adapter event", validators.adapter.errors);
  return value as Record<string, unknown>;
}
