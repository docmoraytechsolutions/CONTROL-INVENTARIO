import bcrypt from "bcryptjs";
import { prisma } from "./config/prisma.js";

async function crearAdmin() {
  try {
    const usuarioExistente = await prisma.usuario.findUnique({
      where: { usuario: "admin" },
    });

    if (usuarioExistente) {
      console.log("El usuario administrador ya existe.");
      return;
    }

    const passwordHash = await bcrypt.hash("Admin123*", 10);

    const admin = await prisma.usuario.create({
      data: {
        nombre: "Administrador",
        usuario: "admin",
        passwordHash,
        rol: "ADMIN",
        activo: true,
      },
    });

    console.log("Administrador creado correctamente:");
    console.log({
      id: admin.id,
      nombre: admin.nombre,
      usuario: admin.usuario,
      rol: admin.rol,
    });
  } catch (error) {
    console.error("Error al crear administrador:", error);
  } finally {
    await prisma.$disconnect();
  }
}

crearAdmin();