import crypto from "node:crypto";

const DEV_DOC_SIGN_SECRET = "techforge-pc-dev-doc-sign-hmac-sha256-secret-2026";

function getDocSignSecret(): string {
  const envSecret = process.env.DOC_SIGN_SECRET?.trim();
  if (envSecret && envSecret !== "replace-with-a-strong-random-64-char-doc-sign-secret") {
    return envSecret;
  }
  return DEV_DOC_SIGN_SECRET;
}

/**
 * Chuẩn hóa đệ quy key JSON theo thứ tự alphabet để SHA-256 nhất quán 100% dù đọc lại từ MySQL JSON.
 */
export function canonicalizeJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeJson(item)).join(",")}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys
    .filter((k) => obj[k] !== undefined)
    .map((k) => `${JSON.stringify(k)}:${canonicalizeJson(obj[k])}`)
    .join(",")}}`;
}

export function hashDocumentPayload(payload: unknown): string {
  const canonical = canonicalizeJson(payload);
  return crypto.createHash("sha256").update(canonical, "utf8").digest("hex");
}

export function signDocumentHash(payloadHash: string): string {
  return crypto
    .createHmac("sha256", getDocSignSecret())
    .update(payloadHash, "utf8")
    .digest("hex");
}

export function signDigitalDocument(payload: unknown) {
  const payloadHash = hashDocumentPayload(payload);
  const digitalSignature = signDocumentHash(payloadHash);
  return { payloadHash, digitalSignature };
}

export function verifyDigitalDocument(params: {
  payload: unknown;
  storedHash: string;
  storedSignature: string;
}) {
  const computedHash = hashDocumentPayload(params.payload);
  const expectedSignature = signDocumentHash(computedHash);

  const hashValid =
    computedHash.length === params.storedHash.length &&
    crypto.timingSafeEqual(Buffer.from(computedHash), Buffer.from(params.storedHash));

  const signatureValid =
    expectedSignature.length === params.storedSignature.length &&
    crypto.timingSafeEqual(
      Buffer.from(expectedSignature),
      Buffer.from(params.storedSignature),
    );

  return {
    computedHash,
    hashValid,
    signatureValid,
    isAuthentic: hashValid && signatureValid,
  };
}
