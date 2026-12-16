
import { prisma } from "./config/prisma.js";

async function main() {
  try {
    const resultado = await prisma.$queryRaw`SELECT 1 AS conexion`;
    console.log("¡Conexión exitosa con MySQL!", resultado);
  } catch (error) {
    console.error("Error de conexión:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
