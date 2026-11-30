function required(value: string | undefined, name: string): string {
  if (!value?.trim()) {
    throw new Error(`${name} must be configured`);
  }
  return value.trim();
}

function parseUrl(value: string, name: string): URL {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid absolute URL`);
  }

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error(`${name} must use HTTP or HTTPS`);
  }
  if (url.username || url.password) {
    throw new Error(`${name} must not contain credentials`);
  }
  return url;
}

function isLocalHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return (
    normalized === 'localhost' ||
    normalized.endsWith('.localhost') ||
    normalized === '127.0.0.1' ||
    normalized === '::1' ||
    normalized === '0.0.0.0'
  );
}

function requireProductionUrl(url: URL, name: string): void {
  if (url.protocol !== 'https:') {
    throw new Error(`${name} must use HTTPS in production`);
  }
  if (isLocalHostname(url.hostname)) {
    throw new Error(`${name} must not point to localhost in production`);
  }
}

function parsePort(
  value: string | undefined,
  name: string,
): number | undefined {
  if (value === undefined || value === '') return undefined;
  if (!/^\d+$/.test(value)) {
    throw new Error(`${name} must be an integer between 1 and 65535`);
  }
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${name} must be an integer between 1 and 65535`);
  }
  return port;
}

export function validateEnvironment(
  env: Record<string, string | undefined>,
): Record<string, string | undefined> {
  const production = env.NODE_ENV === 'production';
  const minioEndpoint =
    env.MINIO_ENDPOINT || (production ? undefined : 'localhost');
  const minioPort = env.MINIO_PORT || (production ? undefined : '9000');
  const minioBucket = env.MINIO_BUCKET || (production ? undefined : 'products');
  const frontendOrigin =
    env.FRONTEND_ORIGIN ||
    (production
      ? undefined
      : 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174,http://localhost:8080,http://127.0.0.1:8080');
  const marketplaceFrontendUrl =
    env.MARKETPLACE_FRONTEND_URL ||
    (production ? undefined : 'http://localhost:5174');

  required(env.DATABASE_URL, 'DATABASE_URL');
  required(env.JWT_SECRET, 'JWT_SECRET');
  required(env.MINIO_ACCESS_KEY, 'MINIO_ACCESS_KEY');
  required(env.MINIO_SECRET_KEY, 'MINIO_SECRET_KEY');
  required(minioBucket, 'MINIO_BUCKET');

  let databaseUrl: URL;
  try {
    databaseUrl = new URL(env.DATABASE_URL!);
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL');
  }
  if (!['postgres:', 'postgresql:'].includes(databaseUrl.protocol)) {
    throw new Error('DATABASE_URL must use the PostgreSQL protocol');
  }
  if (production && isLocalHostname(databaseUrl.hostname)) {
    throw new Error('DATABASE_URL must not point to localhost in production');
  }

  if (env.JWT_SECRET!.length < 32) {
    throw new Error('JWT_SECRET must contain at least 32 characters');
  }

  const port = parsePort(env.PORT, 'PORT');
  const parsedMinioPort = parsePort(minioPort, 'MINIO_PORT');
  if (
    env.MINIO_SSL !== undefined &&
    !['true', 'false'].includes(env.MINIO_SSL)
  ) {
    throw new Error('MINIO_SSL must be either true or false');
  }

  const endpoint = required(minioEndpoint, 'MINIO_ENDPOINT');
  if (endpoint.includes('://') || /[/\s]/.test(endpoint)) {
    throw new Error(
      'MINIO_ENDPOINT must be a hostname without a protocol or path',
    );
  }
  const endpointUrl = parseUrl(`http://${endpoint}`, 'MINIO_ENDPOINT');
  if (endpointUrl.pathname !== '/') {
    throw new Error('MINIO_ENDPOINT must be a hostname without a path');
  }
  if (endpointUrl.port) {
    throw new Error('Set the MinIO port with MINIO_PORT, not MINIO_ENDPOINT');
  }

  const frontendUrl = parseUrl(
    required(marketplaceFrontendUrl, 'MARKETPLACE_FRONTEND_URL'),
    'MARKETPLACE_FRONTEND_URL',
  );
  const frontendOrigins = required(frontendOrigin, 'FRONTEND_ORIGIN')
    .split(',')
    .map((origin) => origin.trim());
  if (frontendOrigins.length === 0) {
    throw new Error('FRONTEND_ORIGIN must contain at least one website origin');
  }
  const parsedOrigins = frontendOrigins.map((origin) => {
    const url = parseUrl(origin, 'FRONTEND_ORIGIN');
    if (url.origin !== origin.replace(/\/$/, '') || url.pathname !== '/') {
      throw new Error('FRONTEND_ORIGIN entries must be origins without paths');
    }
    return url;
  });

  if (production) {
    required(env.SMTP_HOST, 'SMTP_HOST');
    required(env.SMTP_USER, 'SMTP_USER');
    required(env.SMTP_PASS, 'SMTP_PASS');
    required(env.CONTACT_EMAIL_TO, 'CONTACT_EMAIL_TO');
    required(env.CONTACT_EMAIL_FROM, 'CONTACT_EMAIL_FROM');
    const smtpPort = parsePort(env.SMTP_PORT, 'SMTP_PORT');
    if (smtpPort === undefined) {
      throw new Error('SMTP_PORT must be configured in production');
    }
    if (
      env.SMTP_SECURE !== undefined &&
      !['true', 'false'].includes(env.SMTP_SECURE)
    ) {
      throw new Error('SMTP_SECURE must be either true or false');
    }
    for (const [name, address] of [
      ['CONTACT_EMAIL_TO', env.CONTACT_EMAIL_TO],
      ['CONTACT_EMAIL_FROM', env.CONTACT_EMAIL_FROM],
    ]) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address!.trim())) {
        throw new Error(`${name} must be a valid email address`);
      }
    }
  }

  const publicStorageValue =
    env.MINIO_PUBLIC_URL ||
    (production ? undefined : `http://${endpoint}:${parsedMinioPort ?? 9000}`);
  if (production && !publicStorageValue?.trim()) {
    throw new Error('MINIO_PUBLIC_URL must be configured in production');
  }
  const publicStorageUrl = publicStorageValue
    ? parseUrl(publicStorageValue, 'MINIO_PUBLIC_URL')
    : undefined;

  if (production) {
    requireProductionUrl(frontendUrl, 'MARKETPLACE_FRONTEND_URL');
    for (const origin of parsedOrigins) {
      requireProductionUrl(origin, 'FRONTEND_ORIGIN');
    }
    if (isLocalHostname(endpointUrl.hostname)) {
      throw new Error(
        'MINIO_ENDPOINT must not point to localhost in production',
      );
    }
    requireProductionUrl(publicStorageUrl!, 'MINIO_PUBLIC_URL');
  }

  return {
    ...env,
    MINIO_ENDPOINT: endpoint,
    MINIO_PORT: String(parsedMinioPort ?? 9000),
    MINIO_BUCKET: minioBucket,
    FRONTEND_ORIGIN: frontendOrigins.join(','),
    ...(env.SMTP_PORT === undefined ? {} : { SMTP_PORT: env.SMTP_PORT }),
    MARKETPLACE_FRONTEND_URL: frontendUrl.toString(),
    MINIO_PUBLIC_URL: publicStorageUrl?.toString() ?? publicStorageValue,
    ...(port === undefined ? {} : { PORT: String(port) }),
  };
}
