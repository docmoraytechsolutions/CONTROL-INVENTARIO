
import { Router } from "express";
import { prisma } from "../config/prisma.js";
import {
  authMiddleware,
  requireRole,
} from "../middlewares/auth.middleware.js";

const router = Router();

// Todas las rutas requieren iniciar sesión
router.use(authMiddleware);

// LISTAR MOVIMIENTOS
// SOLO ADMIN
router.get("/", requireRole("ADMIN"), async (req, res) => {
  try {
    const { tipo, productoId, tipoInventario } = req.query;

    const movimientos = await prisma.movimiento.findMany({
      where: {
        ...(tipo ? { tipo } : {}),
        ...(productoId ? { productoId: Number(productoId) } : {}),
        ...(tipoInventario
          ? { producto: { tipoInventario } }
          : {}),
      },
      include: {
        producto: {
          select: {
            id: true,
            codigo: true,
            nombre: true,
            unidad: true,
            tipoInventario: true,
          },
        },
        personal: true,
        usuario: {
          select: {
            id: true,
            nombre: true,
            usuario: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    res.json(movimientos);
  } catch (error) {
    console.error("Error al listar movimientos:", error);
    res.status(500).json({
      mensaje: "Error al listar movimientos",
    });
  }
});


// REGISTRAR MOVIMIENTO
// SOLO ADMIN
router.post("/", requireRole("ADMIN"), async (req, res) => {
  try {
    const {
      tipo,
      observacion,
      documento,
      personalId,
    } = req.body;

    // Permitir tanto la nueva lista como el formato anterior
    const items = Array.isArray(req.body.items)
      ? req.body.items
      : [{
          productoId: req.body.productoId,
          cantidad: req.body.cantidad,
        }];

    const idUsuario = Number(req.usuario.id);

    const idPersonal =
      personalId === "" || personalId === null || personalId === undefined
        ? null
        : Number(personalId);

    if (!["ENTRADA", "SALIDA", "AJUSTE"].includes(tipo)) {
      return res.status(400).json({
        mensaje: "Tipo de movimiento inválido",
      });
    }

    if (!items.length) {
      return res.status(400).json({
        mensaje: "Agrega al menos un producto",
      });
    }

    if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
      return res.status(400).json({
        mensaje: "Usuario inválido",
      });
    }

    if (
      idPersonal !== null &&
      (!Number.isInteger(idPersonal) || idPersonal <= 0)
    ) {
      return res.status(400).json({
        mensaje: "Personal inválido",
      });
    }

    // VALIDAR PRODUCTOS Y CANTIDADES
    const itemsValidados = items.map((item) => ({
      productoId: Number(item.productoId),
      cantidad: Number(item.cantidad),
    }));

    const itemsInvalidos = itemsValidados.some(
      (item) =>
        !Number.isInteger(item.productoId) ||
        item.productoId <= 0 ||
        !Number.isInteger(item.cantidad) ||
        item.cantidad <= 0
    );

    if (itemsInvalidos) {
      return res.status(400).json({
        mensaje: "Verifica los productos y sus cantidades",
      });
    }

    // REGISTRAR TODOS LOS PRODUCTOS EN UNA SOLA TRANSACCIÓN
    const resultado = await prisma.$transaction(async (tx) => {
      const usuario = await tx.usuario.findUnique({
        where: { id: idUsuario },
      });

      if (!usuario || !usuario.activo) {
        throw new Error("USUARIO_NO_ENCONTRADO");
      }

      if (idPersonal !== null) {
        const personal = await tx.personal.findUnique({
          where: { id: idPersonal },
        });

        if (!personal || !personal.activo) {
          throw new Error("PERSONAL_NO_ENCONTRADO");
        }
      }

      const movimientos = [];

      for (const item of itemsValidados) {
        const producto = await tx.producto.findUnique({
          where: { id: item.productoId },
        });

        if (!producto || !producto.activo) {
          throw new Error("PRODUCTO_NO_ENCONTRADO");
        }

        const stockAnterior = producto.stockActual;
        let stockNuevo = stockAnterior;

        if (tipo === "ENTRADA") {
          stockNuevo = stockAnterior + item.cantidad;
        }

        if (tipo === "SALIDA") {
          if (item.cantidad > stockAnterior) {
            throw new Error(
              `STOCK_INSUFICIENTE:${producto.nombre}`
            );
          }

          stockNuevo = stockAnterior - item.cantidad;
        }

        if (tipo === "AJUSTE") {
          stockNuevo = item.cantidad;
        }

        await tx.producto.update({
          where: { id: item.productoId },
          data: { stockActual: stockNuevo },
        });

        const movimiento = await tx.movimiento.create({
          data: {
            tipo,
            cantidad: item.cantidad,
            stockAnterior,
            stockNuevo,
            observacion: observacion?.trim() || null,
            documento: documento?.trim() || null,
            productoId: item.productoId,
            personalId: idPersonal,
            usuarioId: idUsuario,
          },
          include: {
            producto: true,
            personal: true,
            usuario: {
              select: {
                id: true,
                nombre: true,
                usuario: true,
              },
            },
          },
        });

        movimientos.push(movimiento);
      }

      return movimientos;
    }, {
      maxWait: 10000,
      timeout: 15000,
    });

    return res.status(201).json({
      mensaje: "Movimientos registrados correctamente",
      cantidad: resultado.length,
      movimientos: resultado,
    });

  } catch (error) {
    console.error("Error al registrar movimiento:", error);

    if (error.message.startsWith("STOCK_INSUFICIENTE:")) {
      const nombreProducto = error.message.split(":")[1];

      return res.status(400).json({
        mensaje: `No hay stock suficiente para el producto: ${nombreProducto}`,
      });
    }

    const mensajes = {
      PRODUCTO_NO_ENCONTRADO: "Producto no encontrado o inactivo",
      USUARIO_NO_ENCONTRADO: "Usuario no encontrado o inactivo",
      PERSONAL_NO_ENCONTRADO: "Personal no encontrado o inactivo",
    };

    if (mensajes[error.message]) {
      return res.status(400).json({
        mensaje: mensajes[error.message],
      });
    }

    return res.status(500).json({
      mensaje: "Error al registrar los movimientos",
    });
  }
});

export default router;
