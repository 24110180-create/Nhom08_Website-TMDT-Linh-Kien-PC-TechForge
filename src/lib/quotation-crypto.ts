import crypto from "node:crypto";
import QRCode from "qrcode";

interface RsaKeyPair {
  keyId: string;
  privateKey: string;
  publicKey: string;
}

const globalForQuoteKeys = globalThis as unknown as {
  quoteRsaKeyPair?: RsaKeyPair;
};

function normalizePem(raw?: string): string | null {
  if (!raw || raw.trim().length === 0) return null;
  return raw.replace(/\\n/g, "\n").trim();
}

export function getQuotationRsaKeys(): RsaKeyPair {
  const envPrivate = normalizePem(process.env.QUOTE_RSA_PRIVATE_KEY);
  const envPublic = normalizePem(process.env.QUOTE_RSA_PUBLIC_KEY);
  const keyId = process.env.QUOTE_PUBLIC_KEY_ID || "techforge-rsa-v1";

  if (envPrivate && envPublic) {
    return { keyId, privateKey: envPrivate, publicKey: envPublic };
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "QUOTE_RSA_PRIVATE_KEY and QUOTE_RSA_PUBLIC_KEY must be set in production.",
    );
  }

  if (!globalForQuoteKeys.quoteRsaKeyPair) {
    const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", {
      modulusLength: 2048,
      publicKeyEncoding: { type: "spki", format: "pem" },
      privateKeyEncoding: { type: "pkcs8", format: "pem" },
    });
    globalForQuoteKeys.quoteRsaKeyPair = {
      keyId: `${keyId}-dev`,
      privateKey,
      publicKey,
    };
  }

  return globalForQuoteKeys.quoteRsaKeyPair;
}

function sortJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJsonValue);
  }
  if (value !== null && typeof value === "object") {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = sortJsonValue((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

export function hashQuotationPayload(payload: unknown): string {
  const canonicalJson = JSON.stringify(sortJsonValue(payload));
  return crypto.createHash("sha256").update(canonicalJson, "utf-8").digest("hex");
}

export function hashBufferSha256(data: Uint8Array | Buffer): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

export function signQuotationHash(docHashSha256: string): {
  signature: string;
  publicKeyId: string;
} {
  const { privateKey, keyId } = getQuotationRsaKeys();
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(docHashSha256, "utf-8");
  signer.end();
  return {
    signature: signer.sign(privateKey, "base64"),
    publicKeyId: keyId,
  };
}

export function verifyQuotationSignature(
  docHashSha256: string,
  digitalSignatureBase64: string,
  publicKeyPem?: string,
): boolean {
  try {
    const publicKey = publicKeyPem ?? getQuotationRsaKeys().publicKey;
    const verifier = crypto.createVerify("RSA-SHA256");
    verifier.update(docHashSha256, "utf-8");
    verifier.end();
    return verifier.verify(publicKey, digitalSignatureBase64, "base64");
  } catch {
    return false;
  }
}

export async function generateQuoteQrDataUrl(verifyUrl: string): Promise<string> {
  return QRCode.toDataURL(verifyUrl, {
    width: 180,
    margin: 1,
    errorCorrectionLevel: "M",
  });
}
