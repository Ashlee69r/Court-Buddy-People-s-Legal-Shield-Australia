export interface EncryptedBackupEnvelope {
  app: 'Court Buddy — Australia';
  encrypted: true;
  algorithm: 'AES-GCM-256';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  saltB64: string;
  ivB64: string;
  ciphertextB64: string;
  exportedAt: string;
}

const PBKDF2_ITERATIONS = 250000;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
  usages: KeyUsage[]
): Promise<CryptoKey> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Browser Web Crypto API is unavailable in this environment.');
  }
  const encoder = new TextEncoder();
  const baseKey = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return globalThis.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    usages
  );
}

export function isEncryptedBackupEnvelope(value: unknown): value is EncryptedBackupEnvelope {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<EncryptedBackupEnvelope>;
  return (
    candidate.encrypted === true &&
    candidate.algorithm === 'AES-GCM-256' &&
    typeof candidate.saltB64 === 'string' &&
    typeof candidate.ivB64 === 'string' &&
    typeof candidate.ciphertextB64 === 'string' &&
    typeof candidate.iterations === 'number'
  );
}

export async function encryptJsonWithPassphrase(
  plainObject: unknown,
  passphrase: string
): Promise<EncryptedBackupEnvelope> {
  const trimmed = passphrase.trim();
  if (trimmed.length < 6) {
    throw new Error('Passphrase must be at least 6 characters long.');
  }
  const saltBuffer = new ArrayBuffer(16);
  const salt = new Uint8Array(saltBuffer);
  globalThis.crypto.getRandomValues(salt);

  const ivBuffer = new ArrayBuffer(12);
  const iv = new Uint8Array(ivBuffer);
  globalThis.crypto.getRandomValues(iv);

  const key = await deriveAesKey(trimmed, salt, PBKDF2_ITERATIONS, ['encrypt']);
  const encoded = new TextEncoder().encode(JSON.stringify(plainObject));
  const encryptedBuf = await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);

  return {
    app: 'Court Buddy — Australia',
    encrypted: true,
    algorithm: 'AES-GCM-256',
    kdf: 'PBKDF2-SHA256',
    iterations: PBKDF2_ITERATIONS,
    saltB64: bytesToBase64(salt),
    ivB64: bytesToBase64(iv),
    ciphertextB64: bytesToBase64(new Uint8Array(encryptedBuf)),
    exportedAt: new Date().toISOString(),
  };
}

export async function decryptJsonWithPassphrase(
  envelope: EncryptedBackupEnvelope,
  passphrase: string
): Promise<unknown> {
  const trimmed = passphrase.trim();
  if (!trimmed) {
    throw new Error('Please enter your backup passphrase.');
  }
  try {
    const salt = base64ToBytes(envelope.saltB64);
    const iv = base64ToBytes(envelope.ivB64);
    const ciphertext = base64ToBytes(envelope.ciphertextB64);
    const key = await deriveAesKey(trimmed, salt, envelope.iterations, ['decrypt']);
    const decryptedBuf = await globalThis.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext
    );
    const jsonText = new TextDecoder().decode(decryptedBuf);
    return JSON.parse(jsonText);
  } catch {
    throw new Error('Incorrect passphrase or corrupted encrypted backup file.');
  }
}
