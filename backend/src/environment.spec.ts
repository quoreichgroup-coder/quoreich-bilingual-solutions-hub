import { validateEnvironment } from './environment';

const validEnvironment = {
  NODE_ENV: 'development',
  DATABASE_URL: 'postgresql://marketplace:password@localhost:5432/marketplace',
  JWT_SECRET: 'a'.repeat(48),
  MINIO_ENDPOINT: 'localhost',
  MINIO_PORT: '9000',
  MINIO_ACCESS_KEY: 'minio-user',
  MINIO_SECRET_KEY: 'minio-password',
  MINIO_BUCKET: 'products',
  FRONTEND_ORIGIN:
    'http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174,http://localhost:8080,http://127.0.0.1:8080',
  MARKETPLACE_FRONTEND_URL: 'http://localhost:5174',
};

describe('validateEnvironment', () => {
  it('accepts local development URLs and validates service ports', () => {
    const validated = validateEnvironment(validEnvironment);
    expect(validated.MINIO_PORT).toBe('9000');
    expect(validated).not.toHaveProperty('PORT');
  });

  it('allows the local site and storefront on localhost and loopback addresses', () => {
    const validated = validateEnvironment({
      ...validEnvironment,
      FRONTEND_ORIGIN: undefined,
    });
    expect(validated.FRONTEND_ORIGIN).toBe(
      'http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174,http://localhost:8080,http://127.0.0.1:8080',
    );
  });

  it('requires a strong JWT secret and required storage credentials', () => {
    expect(() =>
      validateEnvironment({ ...validEnvironment, JWT_SECRET: 'short' }),
    ).toThrow('JWT_SECRET must contain at least 32 characters');
    expect(() =>
      validateEnvironment({ ...validEnvironment, MINIO_SECRET_KEY: undefined }),
    ).toThrow('MINIO_SECRET_KEY must be configured');
  });

  it('rejects invalid URLs, origins, and ports', () => {
    expect(() =>
      validateEnvironment({
        ...validEnvironment,
        MARKETPLACE_FRONTEND_URL: 'not-a-url',
      }),
    ).toThrow('MARKETPLACE_FRONTEND_URL must be a valid absolute URL');
    expect(() =>
      validateEnvironment({
        ...validEnvironment,
        FRONTEND_ORIGIN: 'http://localhost:5173/path',
      }),
    ).toThrow('FRONTEND_ORIGIN entries must be origins without paths');
    expect(() =>
      validateEnvironment({ ...validEnvironment, MINIO_PORT: '9000x' }),
    ).toThrow('MINIO_PORT must be an integer between 1 and 65535');
  });

  it('rejects local or insecure public service URLs in production', () => {
    const production = {
      ...validEnvironment,
      NODE_ENV: 'production',
      DATABASE_URL:
        'postgresql://marketplace:password@db.example.com:5432/marketplace',
      FRONTEND_ORIGIN: 'https://www.example.com,https://shop.example.com',
      MARKETPLACE_FRONTEND_URL: 'https://shop.example.com',
      MINIO_ENDPOINT: 'minio.internal',
      MINIO_PUBLIC_URL: 'https://cdn.example.com/products',
      SMTP_HOST: 'smtp.example.com',
      SMTP_PORT: '587',
      SMTP_SECURE: 'false',
      SMTP_USER: 'mailer@example.com',
      SMTP_PASS: 'smtp-password',
      CONTACT_EMAIL_TO: 'contact@example.com',
      CONTACT_EMAIL_FROM: 'website@example.com',
    };

    expect(validateEnvironment(production)).toMatchObject({
      NODE_ENV: 'production',
    });
    expect(() =>
      validateEnvironment({
        ...production,
        MARKETPLACE_FRONTEND_URL: 'http://localhost:5174',
      }),
    ).toThrow('MARKETPLACE_FRONTEND_URL must use HTTPS in production');
    expect(() =>
      validateEnvironment({ ...production, MINIO_PUBLIC_URL: undefined }),
    ).toThrow('MINIO_PUBLIC_URL must be configured in production');
    expect(() =>
      validateEnvironment({
        ...production,
        MINIO_ENDPOINT: 'localhost',
      }),
    ).toThrow('MINIO_ENDPOINT must not point to localhost in production');
    expect(() =>
      validateEnvironment({ ...production, SMTP_HOST: undefined }),
    ).toThrow('SMTP_HOST must be configured');
  });
});
