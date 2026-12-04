import { PrismaClient, Rol } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // ── Superadmin ──────────────────────────────────────────────
  const superHash = await bcrypt.hash("super123", 10);
  const superadmin = await prisma.usuario.upsert({
    where: { email: "super@scriptsolutions.com" },
    update: {},
    create: {
      nombre: "Super Admin",
      email: "super@scriptsolutions.com",
      passwordHash: superHash,
      rol: Rol.superadmin,
    },
  });
  console.log("Superadmin:", superadmin.email);

  // ── Tenant demo ─────────────────────────────────────────────
  let tenant = await prisma.tenant.findFirst({
    where: { nombre: "Kiosco Demo" },
  });
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: { nombre: "Kiosco Demo", plan: "basic" },
    });
  }
  console.log("Tenant:", tenant.nombre, tenant.id);

  // ── Kiosco principal ─────────────────────────────────────────
  let kiosco = await prisma.kiosco.findFirst({
    where: { tenantId: tenant.id, nombre: "Kiosco Principal" },
  });
  if (!kiosco) {
    kiosco = await prisma.kiosco.create({
      data: { nombre: "Kiosco Principal", tenantId: tenant.id },
    });
  }
  console.log("Kiosco:", kiosco.nombre, kiosco.id);

  // ── Admin del tenant ─────────────────────────────────────────
  const adminHash = await bcrypt.hash("admin123", 10);
  const admin = await prisma.usuario.upsert({
    where: { email: "admin@kioscodemo.com" },
    update: {},
    create: {
      nombre: "Admin Demo",
      email: "admin@kioscodemo.com",
      passwordHash: adminHash,
      rol: Rol.admin,
      tenantId: tenant.id,
    },
  });
  console.log("Admin:", admin.email);

  // ── Empleado de prueba ───────────────────────────────────────
  const empleadoHash = await bcrypt.hash("1234", 10);
  const empleado = await prisma.usuario.upsert({
    where: { usuario: "empleado1" },
    update: {},
    create: {
      nombre: "Empleado Uno",
      usuario: "empleado1",
      passwordHash: empleadoHash,
      rol: Rol.empleado,
      tenantId: tenant.id,
    },
  });
  console.log("Empleado:", empleado.usuario);
}

main().finally(() => prisma.$disconnect());
