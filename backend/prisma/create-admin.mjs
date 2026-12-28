import { randomBytes } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import { PrismaClient, Role } from '@prisma/client';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(scriptDir, '..', '.env');
if (!process.env.DATABASE_URL && existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    const [, key, rawValue] = match;
    if (process.env[key] === undefined) {
      process.env[key] = rawValue.replace(/^["']|["']$/g, '');
    }
  }
}

const email = (process.argv[2] || 'admin@quoreichgroup.bf').trim().toLowerCase();
const generated = !process.argv[3];
const password = process.argv[3] || `Qr!${randomBytes(12).toString('base64url')}`;

if (!email.includes('@')) {
  console.error('Usage: node prisma/create-admin.mjs <email> [password]');
  process.exit(1);
}
if (password.length < 10) {
  console.error('Password must be at least 10 characters long.');
  process.exit(1);
}

const prisma = new PrismaClient();
try {
  const hashedPassword = await bcrypt.hash(password, 12);
  const user = await prisma.user.upsert({
    where: { email },
    update: {
      password: hashedPassword,
      role: Role.ADMIN,
      active: true,
      tokenVersion: { increment: 1 },
    },
    create: {
      email,
      password: hashedPassword,
      role: Role.ADMIN,
      active: true,
    },
    select: { id: true, email: true, role: true, active: true },
  });

  console.log('Admin account ready:');
  console.log(`  ID:       ${user.id}`);
  console.log(`  Email:    ${user.email}`);
  console.log(`  Role:     ${user.role}`);
  if (generated) {
    console.log(`  Password: ${password}`);
  }
} finally {
  await prisma.$disconnect();
}

