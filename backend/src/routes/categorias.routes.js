
import { Router } from "express";
import { prisma } from "../config/prisma.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { tipoInventario } = req.query;

    const categorias = await prisma.categoria.findMany({
      where: {
        activo: true,
        ...(tipoInventario ? { tipoInventario } : {}),
      },
      orderBy: {
        nombre: "asc",
      },
    });

    res.json(categorias);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      mensaje: "Error al listar categorías",
    });
  }
});

export default router;
