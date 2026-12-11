import { Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prisma } from '../config/db';

export const testPassword = 'TestPass@123';

export const createTenantWithUsers = async (slug: string) => {
  const tenant = await prisma.tenant.create({
    data: {
      name: `Society ${slug}`,
      slug,
      status: 'ACTIVE',
      plan: 'PRO',
    },
  });

  const passwordHash = await bcrypt.hash(testPassword, 12);

  const resident = await prisma.user.create({
    data: {
      email: `resident-${slug}@test.com`,
      password: passwordHash,
      firstName: 'Resident',
      lastName: slug,
      role: Role.RESIDENT,
      tenantId: tenant.id,
      isEmailVerified: true,
      flatNumber: 'A-101',
    },
  });

  const manager = await prisma.user.create({
    data: {
      email: `manager-${slug}@test.com`,
      password: passwordHash,
      firstName: 'Manager',
      lastName: slug,
      role: Role.MANAGER,
      tenantId: tenant.id,
      isEmailVerified: true,
    },
  });

  return { tenant, resident, manager };
};

export const createSuperAdmin = async (slug = 'platform-test') => {
  const tenant = await prisma.tenant.create({
    data: {
      name: `Platform ${slug}`,
      slug,
      status: 'ACTIVE',
      plan: 'ENTERPRISE',
    },
  });

  const passwordHash = await bcrypt.hash(testPassword, 12);
  const user = await prisma.user.create({
    data: {
      email: `super-${slug}@test.com`,
      password: passwordHash,
      firstName: 'Super',
      lastName: 'Admin',
      role: Role.SUPER_ADMIN,
      tenantId: tenant.id,
      isEmailVerified: true,
    },
  });

  return { tenant, user };
};
