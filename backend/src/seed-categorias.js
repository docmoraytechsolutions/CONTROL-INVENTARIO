
import { prisma } from "./config/prisma.js";

async function main() {
  const categorias = [
    {
      nombre: "GENERAL",
      tipoInventario: "PAPELERIA",
    },
    {
      nombre: "GENERAL",
      tipoInventario: "CONSUMIBLES",
    },
  ];

  for (const categoria of categorias) {
    await prisma.categoria.upsert({
      where: {
        nombre_tipoInventario: {
          nombre: categoria.nombre,
          tipoInventario: categoria.tipoInventario,
        },
      },
      update: {},
      create: categoria,
    });
  }

  console.log("Categorías iniciales creadas correctamente.");
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
