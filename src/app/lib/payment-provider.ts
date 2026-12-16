const textEncoder = new TextEncoder();

function decodeBase64(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function encodeBase64(value: Uint8Array): string {
  let binary = "";
  for (const byte of value) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function getEncryptionKey() {
  const encoded = process.env.PAYMENT_WEBHOOK_ENCRYPTION_KEY;
  if (!encoded) throw new Error("PAYMENT_WEBHOOK_ENCRYPTION_KEY is not configured.");
  const raw = decodeBase64(encoded);
  if (raw.length !== 32) {
    throw new Error("PAYMENT_WEBHOOK_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
  }
  return crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

export async function encryptWebhookSecret(secret: string): Promise<string> {
  const key = await getEncryptionKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    textEncoder.encode(secret)
  );
  return `${encodeBase64(iv)}.${encodeBase64(new Uint8Array(ciphertext))}`;
}

export async function decryptWebhookSecret(value: string): Promise<string> {
  const [encodedIv, encodedCiphertext] = value.split(".");
  if (!encodedIv || !encodedCiphertext) throw new Error("Stored webhook secret is invalid.");
  const key = await getEncryptionKey();
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: decodeBase64(encodedIv) },
    key,
    decodeBase64(encodedCiphertext)
  );
  return new TextDecoder().decode(plaintext);
}

export async function verifyHmacSha256Hex(
  secret: string,
  message: string,
  suppliedHex: string
): Promise<boolean> {
  if (!/^[a-f0-9]{64}$/i.test(suppliedHex)) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, textEncoder.encode(message))
  );
  const expected = Array.from(signature, (byte) => byte.toString(16).padStart(2, "0")).join("");
  let difference = 0;
  for (let i = 0; i < expected.length; i++) {
    difference |= expected.charCodeAt(i) ^ suppliedHex.toLowerCase().charCodeAt(i);
  }
  return difference === 0;
}

export async function verifyStripeSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): Promise<boolean> {
  if (!signatureHeader) return false;
  const parts = signatureHeader.split(",").map((part) => part.trim());
  const timestamp = parts.find((part) => part.startsWith("t="))?.slice(2);
  const signatures = parts.filter((part) => part.startsWith("v1=")).map((part) => part.slice(3));
  if (!timestamp || !/^\d+$/.test(timestamp) || signatures.length === 0) return false;
  const ageSeconds = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (ageSeconds > 300) return false;
  const signedPayload = `${timestamp}.${rawBody}`;
  for (const signature of signatures) {
    if (await verifyHmacSha256Hex(secret, signedPayload, signature)) return true;
  }
  return false;
}

export function toMajorCurrencyUnits(minorUnits: number, currency: string): number {
  const code = currency.toUpperCase();
  const zeroDecimal = new Set([
    "BIF", "CLP", "DJF", "GNF", "JPY", "KMF", "KRW", "MGA", "PYG",
    "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF"
  ]);
  const threeDecimal = new Set(["BHD", "JOD", "KWD", "OMR", "TND"]);
  const divisor = zeroDecimal.has(code) ? 1 : threeDecimal.has(code) ? 1000 : 100;
  return Math.round((minorUnits / divisor) * 100) / 100;
}

export function extractInvoiceReference(
  metadata: Record<string, unknown> | null | undefined,
  description?: string | null
): { invoiceId?: string; invoiceNumber?: string } {
  const values = metadata || {};
  const invoiceId = values.billchaser_invoice_id || values.invoice_id;
  const invoiceNumber = values.billchaser_invoice_number || values.invoice_number || values.invoice_ref;
  if (typeof invoiceId === "string" && invoiceId.trim()) return { invoiceId: invoiceId.trim() };
  if (typeof invoiceNumber === "string" && invoiceNumber.trim()) return { invoiceNumber: invoiceNumber.trim() };
  const match = /(?:invoice|inv)\s*(?:number|no\.?|#|ref)?\s*[:#-]?\s*([A-Z0-9][A-Z0-9/_-]{2,})/i.exec(description || "");
  return match ? { invoiceNumber: match[1].trim() } : {};
}
