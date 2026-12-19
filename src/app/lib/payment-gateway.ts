const encoder = new TextEncoder();

function decodeBase64(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value);
  // Allocate an ArrayBuffer-backed view for Web Crypto's BufferSource types.
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function encodeBase64(value: Uint8Array): string {
  let binary = "";
  for (const byte of value) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function getEncryptionKey(): Promise<CryptoKey> {
  const encodedKey = process.env.PAYMENT_GATEWAY_ENCRYPTION_KEY;
  if (!encodedKey) {
    throw new Error("PAYMENT_GATEWAY_ENCRYPTION_KEY is not configured.");
  }

  const rawKey = decodeBase64(encodedKey.trim());
  if (rawKey.byteLength !== 32) {
    throw new Error("PAYMENT_GATEWAY_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
  }

  return crypto.subtle.importKey(
    "raw",
    rawKey,
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptPaymentSecret(plainText: string): Promise<string> {
  if (!plainText) throw new Error("Cannot encrypt an empty payment credential.");

  const key = await getEncryptionKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoder.encode(plainText)
  );

  return `${encodeBase64(iv)}.${encodeBase64(new Uint8Array(encrypted))}`;
}

export async function decryptPaymentSecret(cipherText: string): Promise<string> {
  const [encodedIv, encodedPayload] = cipherText.split(".");
  if (!encodedIv || !encodedPayload) {
    throw new Error("Stored payment credential has an invalid encrypted format.");
  }

  const key = await getEncryptionKey();
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: decodeBase64(encodedIv) },
    key,
    decodeBase64(encodedPayload)
  );

  return new TextDecoder().decode(decrypted);
}

export async function verifyHmacSha256Hex(
  payload: string,
  signatureHex: string,
  secret: string
): Promise<boolean> {
  const normalizedSignature = signatureHex.trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(normalizedSignature)) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signed = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, encoder.encode(payload))
  );

  const expected = Array.from(signed, (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");

  let difference = 0;
  for (let index = 0; index < expected.length; index += 1) {
    difference |= expected.charCodeAt(index) ^ normalizedSignature.charCodeAt(index);
  }
  return difference === 0;
}

export function currencyMinorUnitDigits(currency: string): number {
  const code = currency.toUpperCase();
  if (["BIF", "CLP", "DJF", "GNF", "ISK", "JPY", "KMF", "KRW", "PYG", "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF"].includes(code)) {
    return 0;
  }
  if (["BHD", "IQD", "JOD", "KWD", "LYD", "OMR", "TND"].includes(code)) {
    return 3;
  }
  return 2;
}

export function toProviderMinorUnits(amount: number, currency: string): number {
  const digits = currencyMinorUnitDigits(currency);
  return Math.round(amount * 10 ** digits);
}

export function fromProviderMinorUnits(amount: number, currency: string): number {
  const digits = currencyMinorUnitDigits(currency);
  return amount / 10 ** digits;
}
