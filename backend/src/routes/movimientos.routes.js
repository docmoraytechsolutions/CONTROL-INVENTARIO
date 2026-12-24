
import { Router } from "express";
import { prisma } from "../config/prisma.js";
import {
  authMiddleware,
  requireRole,
} from "../middlewares/auth.middleware.js";

const router = Router();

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
    const { tipo, observacion, documento, personalId } = req.body;

    const items = Array.isArray(req.body.items)
      ? req.body.items
      : [{
          productoId: req.body.productoId,
          cantidad: req.body.cantidad,
          personalId,
        }];

    const idUsuario = Number(req.usuario.id);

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

    // VALIDAR LOS DATOS RECIBIDOS
    const itemsValidados = items.map((item) => ({
      productoId: Number(item.productoId),
      cantidad: Number(item.cantidad),
      personalId:
        item.personalId === "" ||
        item.personalId === null ||
        item.personalId === undefined
          ? null
          : Number(item.personalId),
    }));

    const itemsInvalidos = itemsValidados.some((item) =>
      !Number.isInteger(item.productoId) ||
      item.productoId <= 0 ||
      !Number.isInteger(item.cantidad) ||
      (tipo === "AJUSTE"
        ? item.cantidad < 0
        : item.cantidad <= 0) ||
      (
        item.personalId !== null &&
        (
          !Number.isInteger(item.personalId) ||
          item.personalId <= 0
        )
      )
    );

    if (itemsInvalidos) {
      return res.status(400).json({
        mensaje: "Verifica los productos y sus cantidades",
      });
    }

    // VALIDAR DESTINATARIOS
    if (
      tipo === "SALIDA" &&
      itemsValidados.some((item) => item.personalId === null)
    ) {
      return res.status(400).json({
        mensaje: "Debes seleccionar una persona para cada producto de la salida",
      });
    }

    const resultado = await prisma.$transaction(async (tx) => {

      // 1. VALIDAR USUARIO
      const usuario = await tx.usuario.findUnique({
        where: { id: idUsuario },
        select: { id: true, activo: true },
      });

      if (!usuario || !usuario.activo) {
        throw new Error("USUARIO_NO_ENCONTRADO");
      }

      // 2. OBTENER TODOS LOS PRODUCTOS EN UNA SOLA CONSULTA
      const idsProductos = [
        ...new Set(itemsValidados.map((item) => item.productoId)),
      ];

      const productos = await tx.producto.findMany({
        where: {
          id: { in: idsProductos },
        },
      });

      const productosMap = new Map(
        productos.map((producto) => [producto.id, producto])
      );

      for (const item of itemsValidados) {
        const producto = productosMap.get(item.productoId);

        if (!producto || !producto.activo) {
          throw new Error("PRODUCTO_NO_ENCONTRADO");
        }
      }

      // 3. VALIDAR TODO EL PERSONAL EN UNA SOLA CONSULTA
      const idsPersonal = [
        ...new Set(
          itemsValidados
            .map((item) => item.personalId)
            .filter((id) => id !== null)
        ),
      ];

      if (idsPersonal.length > 0) {
        const personas = await tx.personal.findMany({
          where: {
            id: { in: idsPersonal },
            activo: true,
          },
          select: { id: true },
        });

        const personasValidas = new Set(
          personas.map((persona) => persona.id)
        );

        if (idsPersonal.some((id) => !personasValidas.has(id))) {
          throw new Error("PERSONAL_NO_ENCONTRADO");
        }
      }

      // 4. CALCULAR STOCK Y PREPARAR MOVIMIENTOS
      const stocksActuales = new Map();

      for (const producto of productos) {
        stocksActuales.set(producto.id, producto.stockActual);
      }

      const movimientosData = [];

      for (const item of itemsValidados) {
        const producto = productosMap.get(item.productoId);

        const stockAnterior = stocksActuales.get(item.productoId);
        let stockNuevo = stockAnterior;

        if (tipo === "ENTRADA") {
          stockNuevo += item.cantidad;
        }

        if (tipo === "SALIDA") {
          if (item.cantidad > stockAnterior) {
            throw new Error(
              `STOCK_INSUFICIENTE:${producto.nombre}`
            );
          }

          stockNuevo -= item.cantidad;
        }

        if (tipo === "AJUSTE") {
          stockNuevo = item.cantidad;
        }

        stocksActuales.set(item.productoId, stockNuevo);

        movimientosData.push({
          tipo,
          cantidad: item.cantidad,
          stockAnterior,
          stockNuevo,
          observacion: observacion?.trim() || null,
          documento: documento?.trim() || null,
          productoId: item.productoId,
          personalId:
            tipo === "SALIDA" ? item.personalId : null,
          usuarioId: idUsuario,
        });
      }

      // 5. ACTUALIZAR EL STOCK UNA SOLA VEZ POR PRODUCTO
      for (const [productoId, stockNuevo] of stocksActuales) {
        await tx.producto.update({
          where: { id: productoId },
          data: { stockActual: stockNuevo },
        });
      }

      // 6. REGISTRAR TODOS LOS MOVIMIENTOS EN UNA SOLA OPERACIÓN
      await tx.movimiento.createMany({
        data: movimientosData,
      });

      return {
        cantidad: movimientosData.length,
      };

    }, {
      maxWait: 15000,
      timeout: 60000,
    });

    return res.status(201).json({
      mensaje: "Movimientos registrados correctamente",
      cantidad: resultado.cantidad,
    });

  } catch (error) {
    console.error("Error al registrar movimiento:", error);

    if (error.message?.startsWith("STOCK_INSUFICIENTE:")) {
      return res.status(400).json({
        mensaje: `No hay stock suficiente para el producto: ${error.message.split(":")[1]}`,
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


// EDITAR MOVIMIENTO
// SOLO ADMIN
router.put("/:id", requireRole("ADMIN"), async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        mensaje: "Identificador de movimiento inválido",
      });
    }

    const resultado = await prisma.$transaction(async (tx) => {
      const movimiento = await tx.movimiento.findUnique({
        where: { id },
      });

      if (!movimiento) {
        throw new Error("MOVIMIENTO_NO_ENCONTRADO");
      }

      if (movimiento.detalleSolicitudId !== null) {
        throw new Error("MOVIMIENTO_DE_SOLICITUD");
      }

      // Solo se puede editar el movimiento más reciente
      // del producto para conservar la secuencia del stock.
      const ultimoMovimiento = await tx.movimiento.findFirst({
        where: {
          productoId: movimiento.productoId,
        },
        orderBy: [
          { createdAt: "desc" },
          { id: "desc" },
        ],
      });

      if (ultimoMovimiento?.id !== movimiento.id) {
        throw new Error("MOVIMIENTO_NO_ES_ULTIMO");
      }

      const producto = await tx.producto.findUnique({
        where: { id: movimiento.productoId },
      });

      if (!producto) {
        throw new Error("PRODUCTO_NO_ENCONTRADO");
      }

      // Comprobar que el stock actual coincide con
      // el stock que dejó registrado este movimiento.
      if (producto.stockActual !== movimiento.stockNuevo) {
        throw new Error("STOCK_MODIFICADO");
      }

      const cantidad =
        req.body.cantidad === undefined
          ? movimiento.cantidad
          : Number(req.body.cantidad);

      if (
        !Number.isInteger(cantidad) ||
        (movimiento.tipo === "AJUSTE" ? cantidad < 0 : cantidad <= 0)
      ) {
        throw new Error("CANTIDAD_INVALIDA");
      }

      let nuevoStock = movimiento.stockAnterior;

      if (movimiento.tipo === "ENTRADA") {
        nuevoStock += cantidad;
      }

      if (movimiento.tipo === "SALIDA") {
        if (cantidad > movimiento.stockAnterior) {
          throw new Error(`STOCK_INSUFICIENTE:${producto.nombre}`);
        }

        nuevoStock -= cantidad;
      }

      if (movimiento.tipo === "AJUSTE") {
        nuevoStock = cantidad;
      }

      // PERSONAL SEGÚN EL TIPO DE MOVIMIENTO
      let nuevoPersonalId = null;

      if (movimiento.tipo === "SALIDA") {
        nuevoPersonalId =
          req.body.personalId === undefined
            ? movimiento.personalId
            : Number(req.body.personalId);

        if (
          !Number.isInteger(nuevoPersonalId) ||
          nuevoPersonalId <= 0
        ) {
          throw new Error("PERSONAL_INVALIDO");
        }

        const personal = await tx.personal.findUnique({
          where: { id: nuevoPersonalId },
        });

        if (!personal || !personal.activo) {
          throw new Error("PERSONAL_NO_ENCONTRADO");
        }
      }

      await tx.producto.update({
        where: { id: producto.id },
        data: {
          stockActual: nuevoStock,
        },
      });

      return await tx.movimiento.update({
        where: { id },
        data: {
          cantidad,
          stockAnterior: movimiento.stockAnterior,
          stockNuevo: nuevoStock,
          observacion:
            req.body.observacion === undefined
              ? movimiento.observacion
              : req.body.observacion?.trim() || null,
          documento:
            movimiento.tipo === "ENTRADA"
              ? (
                  req.body.documento === undefined
                    ? movimiento.documento
                    : req.body.documento?.trim() || null
                )
              : null,
          personalId: nuevoPersonalId,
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
    }, {
      maxWait: 10000,
      timeout: 15000,
    });

    return res.json({
      mensaje: "Movimiento actualizado correctamente",
      movimiento: resultado,
    });

  } catch (error) {
    console.error("Error al editar movimiento:", error);

    const mensajes = {
      MOVIMIENTO_NO_ENCONTRADO: "Movimiento no encontrado",
      MOVIMIENTO_DE_SOLICITUD: "No se puede editar un movimiento generado por una solicitud",
      MOVIMIENTO_NO_ES_ULTIMO: "No se puede editar este movimiento porque existen movimientos posteriores del mismo producto",
      STOCK_MODIFICADO: "El stock actual no coincide con el historial. No se puede editar este movimiento",
      PRODUCTO_NO_ENCONTRADO: "Producto no encontrado",
      PERSONAL_NO_ENCONTRADO: "Personal no encontrado o inactivo",
      PERSONAL_INVALIDO: "Personal inválido",
      CANTIDAD_INVALIDA: "La cantidad ingresada no es válida",
    };

    if (error.message?.startsWith("STOCK_INSUFICIENTE:")) {
      return res.status(400).json({
        mensaje: `No hay stock suficiente para el producto: ${error.message.split(":")[1]}`,
      });
    }

    if (mensajes[error.message]) {
      return res.status(400).json({
        mensaje: mensajes[error.message],
      });
    }

    return res.status(500).json({
      mensaje: "Error al actualizar el movimiento",
    });
  }
});

// ELIMINAR MOVIMIENTO
// SOLO ADMIN
router.delete("/:id", requireRole("ADMIN"), async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        mensaje: "Identificador de movimiento inválido",
      });
    }

    await prisma.$transaction(async (tx) => {
      const movimiento = await tx.movimiento.findUnique({
        where: { id },
      });

      if (!movimiento) {
        throw new Error("MOVIMIENTO_NO_ENCONTRADO");
      }

      if (movimiento.detalleSolicitudId !== null) {
        throw new Error("MOVIMIENTO_DE_SOLICITUD");
      }

      const ultimoMovimiento = await tx.movimiento.findFirst({
        where: {
          productoId: movimiento.productoId,
        },
        orderBy: [
          { createdAt: "desc" },
          { id: "desc" },
        ],
      });

      if (ultimoMovimiento?.id !== movimiento.id) {
        throw new Error("MOVIMIENTO_NO_ES_ULTIMO");
      }

      const producto = await tx.producto.findUnique({
        where: { id: movimiento.productoId },
      });

      if (!producto) {
        throw new Error("PRODUCTO_NO_ENCONTRADO");
      }

      if (producto.stockActual !== movimiento.stockNuevo) {
        throw new Error("STOCK_MODIFICADO");
      }

      // Revertir el stock al valor anterior al movimiento.
      await tx.producto.update({
        where: { id: producto.id },
        data: {
          stockActual: movimiento.stockAnterior,
        },
      });

      await tx.movimiento.delete({
        where: { id },
      });
    }, {
      maxWait: 10000,
      timeout: 15000,
    });

    return res.json({
      mensaje: "Movimiento eliminado y stock actualizado correctamente",
    });

  } catch (error) {
    console.error("Error al eliminar movimiento:", error);

    const mensajes = {
      MOVIMIENTO_NO_ENCONTRADO: "Movimiento no encontrado",
      MOVIMIENTO_DE_SOLICITUD: "No se puede eliminar un movimiento generado por una solicitud",
      MOVIMIENTO_NO_ES_ULTIMO: "No se puede eliminar este movimiento porque existen movimientos posteriores del mismo producto",
      STOCK_MODIFICADO: "El stock actual no coincide con el historial. No se puede eliminar este movimiento",
      PRODUCTO_NO_ENCONTRADO: "Producto no encontrado",
    };

    if (mensajes[error.message]) {
      return res.status(400).json({
        mensaje: mensajes[error.message],
      });
    }

    return res.status(500).json({
      mensaje: "Error al eliminar el movimiento",
    });
  }
});

export default router;
