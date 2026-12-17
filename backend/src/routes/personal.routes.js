
import { Router } from "express";
import { prisma } from "../config/prisma.js";
import bcrypt from "bcryptjs";
import { authMiddleware, requireRole } from "../middlewares/auth.middleware.js";
const router = Router();
// SOLO EL ADMINISTRADOR PUEDE GESTIONAR EL PERSONAL
router.use(authMiddleware, requireRole("ADMIN"));
// CREAR CUENTA DE ACCESO PARA UN EMPLEADO
router.post("/:id/usuario", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { usuario, password } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        mensaje: "ID de personal inválido",
      });
    }

    if (!usuario?.trim() || !password) {
      return res.status(400).json({
        mensaje: "El usuario y la contraseña son obligatorios",
      });
    }

    const nombreUsuario = usuario.trim();

    if (nombreUsuario.length < 3 || nombreUsuario.length > 60) {
      return res.status(400).json({
        mensaje: "El usuario debe tener entre 3 y 60 caracteres",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        mensaje: "La contraseña debe tener al menos 8 caracteres",
      });
    }

    const personal = await prisma.personal.findUnique({
      where: { id },
      include: { usuario: true },
    });

    if (!personal) {
      return res.status(404).json({
        mensaje: "El empleado no existe",
      });
    }

    if (!personal.activo) {
      return res.status(400).json({
        mensaje: "No puedes crear una cuenta para un empleado inactivo",
      });
    }

    if (personal.usuario) {
      return res.status(409).json({
        mensaje: "Este empleado ya tiene una cuenta de acceso",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const nuevaCuenta = await prisma.usuario.create({
      data: {
        nombre: personal.nombreCompleto,
        usuario: nombreUsuario,
        passwordHash,
        rol: "PERSONAL",
        activo: true,
        personalId: id,
      },
      select: {
        id: true,
        nombre: true,
        usuario: true,
        rol: true,
        activo: true,
        personalId: true,
      },
    });

    return res.status(201).json({
      mensaje: "Cuenta de acceso creada correctamente",
      cuenta: nuevaCuenta,
    });
  } catch (error) {
    console.error("Error al crear cuenta:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        mensaje: "Ese nombre de usuario ya está registrado o el empleado ya tiene una cuenta",
      });
    }

    return res.status(500).json({
      mensaje: "Error al crear la cuenta de acceso",
    });
  }
});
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
        usuario: {
            select: {
            id: true,
            usuario: true,
            rol: true,
            activo: true,
            },
        },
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
// CAMBIAR CONTRASEÑA DE LA CUENTA DEL PERSONAL
router.patch("/:id/usuario/password", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { password } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        mensaje: "ID de personal inválido.",
      });
    }

    if (!password || password.length < 8) {
      return res.status(400).json({
        mensaje: "La contraseña debe tener al menos 8 caracteres.",
      });
    }

    const persona = await prisma.personal.findUnique({
      where: { id },
      include: {
        usuario: true,
      },
    });

    if (!persona) {
      return res.status(404).json({
        mensaje: "No se encontró al trabajador.",
      });
    }

    if (!persona.usuario) {
      return res.status(400).json({
        mensaje: "Este trabajador todavía no tiene una cuenta de acceso.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await prisma.usuario.update({
      where: { id: persona.usuario.id },
      data: { passwordHash },
    });

    return res.json({
      mensaje: "Contraseña actualizada correctamente.",
    });
  } catch (error) {
    console.error("Error al cambiar contraseña:", error);

    return res.status(500).json({
      mensaje: "No se pudo actualizar la contraseña.",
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
