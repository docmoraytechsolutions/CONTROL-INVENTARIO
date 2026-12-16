
import { Router } from "express";
import { prisma } from "../config/prisma.js";

const router = Router();

// LISTAR PERSONAL
router.get("/", async (req, res) => {
  try {
    const { buscar, estado } = req.query;

    const personal = await prisma.personal.findMany({
      where: {
        ...(estado === "ACTIVO" ? { activo: true } : {}),
        ...(estado === "INACTIVO" ? { activo: false } : {}),
        ...(buscar
          ? {
              OR: [
                {
                  codigo: {
                    contains: String(buscar),
                  },
                },
                {
                  nombreCompleto: {
                    contains: String(buscar),
                  },
                },
                {
                  area: {
                    contains: String(buscar),
                  },
                },
              ],
            }
          : {}),
      },
      include: {
        _count: {
          select: { movimientos: true },
        },
      },
      orderBy: {
        nombreCompleto: "asc",
      },
    });

    res.json(personal);
  } catch (error) {
    console.error("Error al listar personal:", error);
    res.status(500).json({
      mensaje: "Error al listar el personal",
    });
  }
});

// REGISTRAR PERSONAL
router.post("/", async (req, res) => {
  try {
    const { nombreCompleto, area, cargo } = req.body;

    if (!nombreCompleto?.trim()) {
      return res.status(400).json({
        mensaje: "El nombre completo es obligatorio",
      });
    }

    // Generar código correlativo P001, P002, P003...
    const ultimoPersonal = await prisma.personal.findFirst({
      orderBy: { id: "desc" },
      select: { id: true },
    });

    const siguienteNumero = (ultimoPersonal?.id || 0) + 1;
    const codigo = `P${String(siguienteNumero).padStart(3, "0")}`;

    const nuevoPersonal = await prisma.personal.create({
      data: {
        codigo,
        nombreCompleto: nombreCompleto.trim(),
        area: area?.trim() || null,
        cargo: cargo?.trim() || null,
      },
    });

    res.status(201).json({
      mensaje: "Personal registrado correctamente",
      personal: nuevoPersonal,
    });
  } catch (error) {
    console.error("Error al registrar personal:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        mensaje: "El código de personal ya existe",
      });
    }

    res.status(500).json({
      mensaje: "Error al registrar el personal",
    });
  }
});

// EDITAR PERSONAL
router.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { nombreCompleto, area, cargo } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        mensaje: "ID de personal inválido",
      });
    }

    if (!nombreCompleto?.trim()) {
      return res.status(400).json({
        mensaje: "El nombre completo es obligatorio",
      });
    }

    const existente = await prisma.personal.findUnique({
      where: { id },
    });

    if (!existente) {
      return res.status(404).json({
        mensaje: "El registro de personal no existe",
      });
    }

    const personalActualizado = await prisma.personal.update({
      where: { id },
      data: {
        nombreCompleto: nombreCompleto.trim(),
        area: area?.trim() || null,
        cargo: cargo?.trim() || null,
      },
    });

    res.json({
      mensaje: "Personal actualizado correctamente",
      personal: personalActualizado,
    });
  } catch (error) {
    console.error("Error al actualizar personal:", error);

    res.status(500).json({
      mensaje: "Error al actualizar el personal",
    });
  }
});

// ACTIVAR / DESACTIVAR PERSONAL
router.patch("/:id/estado", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { activo } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        mensaje: "ID de personal inválido",
      });
    }

    if (typeof activo !== "boolean") {
      return res.status(400).json({
        mensaje: "Debes indicar si el personal estará activo o inactivo",
      });
    }

    const existente = await prisma.personal.findUnique({
      where: { id },
    });

    if (!existente) {
      return res.status(404).json({
        mensaje: "El registro de personal no existe",
      });
    }

    const personalActualizado = await prisma.personal.update({
      where: { id },
      data: { activo },
    });

    res.json({
      mensaje: activo
        ? "Personal activado correctamente"
        : "Personal desactivado correctamente",
      personal: personalActualizado,
    });
  } catch (error) {
    console.error("Error al cambiar estado del personal:", error);

    res.status(500).json({
      mensaje: "Error al cambiar el estado del personal",
    });
  }
});

// ELIMINAR PERSONAL
router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        mensaje: "ID de personal inválido",
      });
    }

    const existente = await prisma.personal.findUnique({
      where: { id },
      include: {
        _count: {
          select: { movimientos: true },
        },
      },
    });

    if (!existente) {
      return res.status(404).json({
        mensaje: "El registro de personal no existe",
      });
    }

    if (existente._count.movimientos > 0) {
      return res.status(409).json({
        mensaje:
          "No se puede eliminar porque este trabajador tiene movimientos registrados. Puedes desactivarlo para conservar el historial.",
      });
    }

    await prisma.personal.delete({
      where: { id },
    });

    res.json({
      mensaje: "Personal eliminado correctamente",
    });
  } catch (error) {
    console.error("Error al eliminar personal:", error);

    res.status(500).json({
      mensaje: "Error al eliminar el personal",
    });
  }
});

export default router;
