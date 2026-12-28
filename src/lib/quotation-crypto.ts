import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export interface QuotationCanonicalItem {
  sku: string;
  name: string;
  slotRole: string;
  quantity: number;
  unitPrice: number;
}

export interface QuotationCanonicalPayload {
  verifyCode: string;
  buildId: string;
  shareCode: string;
  customerName: string;
  customerEmail: string;
  totalAmount: number;
  expiresAtIso: string;
  items: QuotationCanonicalItem[];
}

interface RsaKeyPair {
  publicKeyId: string;
  privateKeyPem: string;
  publicKeyPem: string;
}

const DEV_KEY_FILE = path.join(os.tmpdir(), "techforge-pc-dev-rsa.json");

function getRsaKeyPair(): RsaKeyPair {
  const envPriv = process.env.QUOTE_RSA_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();
  const envPub = process.env.QUOTE_RSA_PUBLIC_KEY?.replace(/\\n/g, "\n").trim();
  const keyId = process.env.QUOTE_PUBLIC_KEY_ID?.trim() || "techforge-rsa-v1";

  if (envPriv && envPub) {
    return {
      publicKeyId: keyId,
      privateKeyPem: envPriv,
      publicKeyPem: envPub,
    };
  }

  // Persistent dev RSA-2048 keypair trong os.tmpdir() để restart server vẫn verify được báo giá cũ
  try {
    if (fs.existsSync(DEV_KEY_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DEV_KEY_FILE, "utf8")) as RsaKeyPair;
      if (parsed.privateKeyPem && parsed.publicKeyPem) {
        return parsed;
      }
    }
  } catch {
    // Regenerate below if cache is unreadable
  }

  const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });

  const pair: RsaKeyPair = {
    publicKeyId: `${keyId}-dev`,
    privateKeyPem: privateKey,
    publicKeyPem: publicKey,
  };

  try {
    fs.writeFileSync(DEV_KEY_FILE, JSON.stringify(pair), { encoding: "utf8", mode: 0o600 });
  } catch {
    // Safe ignore if tmpdir write is restricted
  }

  return pair;
}

export function canonicalizeQuotationPayload(payload: QuotationCanonicalPayload): string {
  const normalized = {
    verifyCode: payload.verifyCode,
    buildId: payload.buildId,
    shareCode: payload.shareCode,
    customerName: payload.customerName,
    customerEmail: payload.customerEmail,
    totalAmount: Math.round(payload.totalAmount),
    expiresAtIso: payload.expiresAtIso,
    items: [...payload.items]
      .sort((a, b) => a.slotRole.localeCompare(b.slotRole) || a.sku.localeCompare(b.sku))
      .map((item) => ({
        sku: item.sku,
        name: item.name,
        slotRole: item.slotRole,
        quantity: item.quantity,
        unitPrice: Math.round(item.unitPrice),
      })),
  };
  return JSON.stringify(normalized);
}

export function signQuotationPayload(payload: QuotationCanonicalPayload) {
  const keys = getRsaKeyPair();
  const canonical = canonicalizeQuotationPayload(payload);
  const docHashSha256 = crypto.createHash("sha256").update(canonical, "utf8").digest("hex");

  const signer = crypto.createSign("RSA-SHA256");
  signer.update(canonical, "utf8");
  signer.end();
  const digitalSignature = signer.sign(keys.privateKeyPem, "base64");

  return {
    docHashSha256,
    digitalSignature,
    publicKeyId: keys.publicKeyId,
  };
}

export function verifyQuotationSignature(params: {
  payload: QuotationCanonicalPayload;
  storedHashSha256: string;
  digitalSignature: string;
}) {
  const keys = getRsaKeyPair();
  const canonical = canonicalizeQuotationPayload(params.payload);
  const computedHashSha256 = crypto.createHash("sha256").update(canonical, "utf8").digest("hex");

  const hashMatches = computedHashSha256 === params.storedHashSha256;

  let signatureValid = false;
  try {
    const verifier = crypto.createVerify("RSA-SHA256");
    verifier.update(canonical, "utf8");
    verifier.end();
    signatureValid = verifier.verify(keys.publicKeyPem, params.digitalSignature, "base64");
  } catch {
    signatureValid = false;
  }

  return {
    hashMatches,
    signatureValid,
    computedHashSha256,
    isAuthentic: hashMatches && signatureValid,
  };
}
