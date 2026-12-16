
import { Router } from "express";
import { prisma } from "../config/prisma.js";

const router = Router();

// LISTAR MOVIMIENTOS
router.get("/", async (req, res) => {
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
router.post("/", async (req, res) => {
  try {
    const {
      tipo,
      productoId,
      cantidad,
      observacion,
      documento,
      personalId,
      usuarioId,
    } = req.body;

    const idProducto = Number(productoId);
    const cantidadMovimiento = Number(cantidad);
    const idUsuario = Number(usuarioId);
    const idPersonal =
      personalId === "" || personalId === null || personalId === undefined
        ? null
        : Number(personalId);

    if (!["ENTRADA", "SALIDA", "AJUSTE"].includes(tipo)) {
      return res.status(400).json({
        mensaje: "Tipo de movimiento inválido",
      });
    }

    if (
      !Number.isInteger(idProducto) ||
      idProducto <= 0 ||
      !Number.isInteger(cantidadMovimiento) ||
      cantidadMovimiento <= 0 ||
      !Number.isInteger(idUsuario) ||
      idUsuario <= 0
    ) {
      return res.status(400).json({
        mensaje: "Verifica el producto, la cantidad y el usuario",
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

    const resultado = await prisma.$transaction(async (tx) => {
      const producto = await tx.producto.findUnique({
        where: { id: idProducto },
      });

      if (!producto || !producto.activo) {
        throw new Error("PRODUCTO_NO_ENCONTRADO");
      }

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

      const stockAnterior = producto.stockActual;
      let stockNuevo = stockAnterior;

      if (tipo === "ENTRADA") {
        stockNuevo = stockAnterior + cantidadMovimiento;
      }

      if (tipo === "SALIDA") {
        if (cantidadMovimiento > stockAnterior) {
          throw new Error("STOCK_INSUFICIENTE");
        }

        stockNuevo = stockAnterior - cantidadMovimiento;
      }

      if (tipo === "AJUSTE") {
        stockNuevo = cantidadMovimiento;
      }

      await tx.producto.update({
        where: { id: idProducto },
        data: { stockActual: stockNuevo },
      });

      const movimiento = await tx.movimiento.create({
        data: {
          tipo,
          cantidad: cantidadMovimiento,
          stockAnterior,
          stockNuevo,
          observacion: observacion?.trim() || null,
          documento: documento?.trim() || null,
          productoId: idProducto,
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

      return movimiento;
    });

    res.status(201).json({
      mensaje: "Movimiento registrado correctamente",
      movimiento: resultado,
    });
  } catch (error) {
    console.error("Error al registrar movimiento:", error);

    const mensajes = {
      PRODUCTO_NO_ENCONTRADO: "Producto no encontrado o inactivo",
      USUARIO_NO_ENCONTRADO: "Usuario no encontrado o inactivo",
      PERSONAL_NO_ENCONTRADO: "Personal no encontrado o inactivo",
      STOCK_INSUFICIENTE: "No hay stock suficiente para realizar la salida",
    };

    if (mensajes[error.message]) {
      return res.status(400).json({
        mensaje: mensajes[error.message],
      });
    }

    res.status(500).json({
      mensaje: "Error al registrar movimiento",
    });
  }
});

export default router;
