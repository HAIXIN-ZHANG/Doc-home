export interface Environment {
  DATABASE_URL: string;
  PORT: number;
  OWNER_EMAIL: string;
  OWNER_PASSWORD_HASH: string;
  SESSION_SECRET: string;
  S3_ENDPOINT: string;
  S3_REGION: string;
  S3_BUCKET: string;
  S3_ACCESS_KEY_ID: string;
  S3_SECRET_ACCESS_KEY: string;
}

function required(input: Record<string, unknown>, name: string): string {
  const value = input[name];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Configuration error: ${name} is required`);
  }
  return value;
}

function url(input: Record<string, unknown>, name: string, protocols: string[]): string {
  const value = required(input, name);
  try {
    const parsed = new URL(value);
    if (!protocols.includes(parsed.protocol) || !parsed.hostname) {
      throw new Error('Invalid protocol or host');
    }
  } catch {
    // Do not include the value: database URLs can contain credentials.
    throw new Error(`Configuration error: ${name} must be a valid ${protocols.join('/')} URL`);
  }
  return value;
}

export function validateDatabaseUrl(value: unknown): string {
  return url({ DATABASE_URL: value }, 'DATABASE_URL', ['postgres:', 'postgresql:']);
}

/** Fail startup on invalid configuration; error messages name keys, never secret values. */
export function validateEnvironment(input: Record<string, unknown>): Environment {
  const rawPort = input.PORT ?? '3001';
  const port = typeof rawPort === 'string' && /^\d+$/.test(rawPort) ? Number(rawPort) : NaN;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Configuration error: PORT must be an integer from 1 to 65535');
  }

  const bucket = required(input, 'S3_BUCKET');
  if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket)) {
    throw new Error('Configuration error: S3_BUCKET must be 3–63 lowercase letters, digits or hyphens');
  }

  const secret = required(input, 'SESSION_SECRET');
  if (secret.length < 32) throw new Error('SESSION_SECRET must contain at least 32 characters');
  const hash = required(input, 'OWNER_PASSWORD_HASH');
  if (!/^[a-f0-9]{32}:[a-f0-9]{128}$/.test(hash)) throw new Error('Invalid OWNER_PASSWORD_HASH');
  return {
    OWNER_EMAIL: required(input, 'OWNER_EMAIL'),
    SESSION_SECRET: secret,
    OWNER_PASSWORD_HASH: hash,
    DATABASE_URL: validateDatabaseUrl(input.DATABASE_URL),
    PORT: port,
    S3_ENDPOINT: url(input, 'S3_ENDPOINT', ['http:', 'https:']),
    S3_REGION: required(input, 'S3_REGION'),
    S3_BUCKET: bucket,
    S3_ACCESS_KEY_ID: required(input, 'S3_ACCESS_KEY_ID'),
    S3_SECRET_ACCESS_KEY: required(input, 'S3_SECRET_ACCESS_KEY'),
  };
}
