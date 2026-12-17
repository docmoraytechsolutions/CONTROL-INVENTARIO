
import { Router } from "express";
import { prisma } from "../config/prisma.js";
import {
  authMiddleware,
  requireRole,
} from "../middlewares/auth.middleware.js";

const router = Router();

router.use(authMiddleware);

// ======================================
// PERSONAL: GENERAR SOLICITUD
// ======================================
router.post(
  "/",
  requireRole("PERSONAL"),
  async (req, res) => {
    try {
      const { productos, observacion } = req.body;

      if (!Array.isArray(productos) || productos.length === 0) {
        return res.status(400).json({
          mensaje: "Agrega al menos un producto a la solicitud.",
        });
      }

      // Validar productos y cantidades
      const productosValidos = [];
      const ids = new Set();

      for (const item of productos) {
        const productoId = Number(item.productoId);
        const cantidad = Number(item.cantidad);

        if (
          !Number.isInteger(productoId) ||
          productoId <= 0 ||
          !Number.isInteger(cantidad) ||
          cantidad <= 0
        ) {
          return res.status(400).json({
            mensaje: "Verifica los productos y sus cantidades.",
          });
        }

        if (ids.has(productoId)) {
          return res.status(400).json({
            mensaje: "No puedes agregar un mismo producto dos veces.",
          });
        }

        ids.add(productoId);

        productosValidos.push({
          productoId,
          cantidadSolicitada: cantidad,
        });
      }

      // Verificar que todos los productos existan y estén activos
      const productosBD = await prisma.producto.findMany({
        where: {
          id: {
            in: productosValidos.map((p) => p.productoId),
          },
          activo: true,
        },
        select: {
          id: true,
        },
      });

      if (productosBD.length !== productosValidos.length) {
        return res.status(400).json({
          mensaje: "Uno o más productos no existen o están inactivos.",
        });
      }

      // Crear solicitud sin modificar el stock
      const solicitud = await prisma.solicitud.create({
        data: {
          usuarioId: req.usuario.id,
          observacion: observacion?.trim() || null,
          detalles: {
            create: productosValidos,
          },
        },
        include: {
          detalles: {
            include: {
              producto: {
                include: {
                  categoria: true,
                },
              },
            },
          },
        },
      });

      return res.status(201).json({
        mensaje: "Solicitud enviada correctamente.",
        solicitud,
      });

    } catch (error) {
      console.error("Error al generar solicitud:", error);

      return res.status(500).json({
        mensaje: "Error al generar la solicitud.",
      });
    }
  }
);

// ======================================
// PERSONAL: VER SUS PROPIAS SOLICITUDES
// ======================================
router.get(
  "/mis-solicitudes",
  requireRole("PERSONAL"),
  async (req, res) => {
    try {
      const solicitudes = await prisma.solicitud.findMany({
        where: {
          usuarioId: req.usuario.id,
        },
        include: {
          detalles: {
            include: {
              producto: {
                include: {
                  categoria: true,
                },
              },
              movimiento: true,
            },
          },
          administrador: {
            select: {
              nombre: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      return res.json(solicitudes);

    } catch (error) {
      console.error("Error al consultar solicitudes:", error);

      return res.status(500).json({
        mensaje: "Error al consultar tus solicitudes.",
      });
    }
  }
);

// ======================================
// PERSONAL: EDITAR Y REENVIAR SOLICITUD RECHAZADA
// ======================================
router.patch(
  "/:id/reenviar",
  requireRole("PERSONAL"),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { productos, observacion } = req.body;

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          mensaje: "ID de solicitud inválido.",
        });
      }

      if (!Array.isArray(productos) || productos.length === 0) {
        return res.status(400).json({
          mensaje: "Agrega al menos un producto a la solicitud.",
        });
      }

      if (
        observacion !== undefined &&
        observacion !== null &&
        typeof observacion !== "string"
      ) {
        return res.status(400).json({
          mensaje: "La observación no es válida.",
        });
      }

      const productosValidos = [];
      const ids = new Set();

      for (const item of productos) {
        const productoId = Number(item.productoId);
        const cantidad = Number(item.cantidad);

        if (
          !Number.isInteger(productoId) ||
          productoId <= 0 ||
          !Number.isInteger(cantidad) ||
          cantidad <= 0
        ) {
          return res.status(400).json({
            mensaje: "Verifica los productos y sus cantidades.",
          });
        }

        if (ids.has(productoId)) {
          return res.status(400).json({
            mensaje: "No puedes agregar un mismo producto dos veces.",
          });
        }

        ids.add(productoId);

        productosValidos.push({
          productoId,
          cantidadSolicitada: cantidad,
        });
      }

      const solicitud = await prisma.$transaction(async (tx) => {
        // Comprobar que la solicitud pertenece al trabajador.
        const existente = await tx.solicitud.findFirst({
          where: {
            id,
            usuarioId: req.usuario.id,
          },
          select: {
            id: true,
            estado: true,
          },
        });

        if (!existente) {
          throw new Error("SOLICITUD_NO_ENCONTRADA");
        }

        if (existente.estado !== "RECHAZADA") {
          throw new Error("SOLICITUD_NO_RECHAZADA");
        }

        // Verificar que los productos sigan activos.
        const productosBD = await tx.producto.findMany({
          where: {
            id: {
              in: productosValidos.map((p) => p.productoId),
            },
            activo: true,
          },
          select: {
            id: true,
          },
        });

        if (productosBD.length !== productosValidos.length) {
          throw new Error("PRODUCTOS_INVALIDOS");
        }

        // Evitar que se reenvíe dos veces simultáneamente.
        const actualizacion = await tx.solicitud.updateMany({
          where: {
            id,
            usuarioId: req.usuario.id,
            estado: "RECHAZADA",
          },
          data: {
            estado: "PENDIENTE",
            observacion: observacion?.trim() || null,
            observacionAdmin: null,
            administradorId: null,
          },
        });

        if (actualizacion.count !== 1) {
          throw new Error("SOLICITUD_NO_RECHAZADA");
        }

        // Reemplazar los productos anteriores.
        await tx.detalleSolicitud.deleteMany({
          where: {
            solicitudId: id,
          },
        });

        await tx.detalleSolicitud.createMany({
          data: productosValidos.map((producto) => ({
            solicitudId: id,
            productoId: producto.productoId,
            cantidadSolicitada: producto.cantidadSolicitada,
          })),
        });

        return tx.solicitud.findUnique({
          where: { id },
          include: {
            detalles: {
              include: {
                producto: {
                  include: {
                    categoria: true,
                  },
                },
              },
            },
          },
        });
      });

      return res.json({
        mensaje: "Solicitud corregida y reenviada correctamente.",
        solicitud,
      });
    } catch (error) {
      if (error.message === "SOLICITUD_NO_ENCONTRADA") {
        return res.status(404).json({
          mensaje: "Solicitud no encontrada.",
        });
      }

      if (error.message === "SOLICITUD_NO_RECHAZADA") {
        return res.status(409).json({
          mensaje: "Esta solicitud no está rechazada o ya fue reenviada.",
        });
      }

      if (error.message === "PRODUCTOS_INVALIDOS") {
        return res.status(400).json({
          mensaje: "Uno o más productos no existen o están inactivos.",
        });
      }

      console.error("Error al reenviar solicitud:", error);

      return res.status(500).json({
        mensaje: "Error al reenviar la solicitud.",
      });
    }
  }
);

// ======================================
// ADMIN: LISTAR TODAS LAS SOLICITUDES
// ======================================
router.get(
  "/",
  requireRole("ADMIN"),
  async (req, res) => {
    try {
      const solicitudes = await prisma.solicitud.findMany({
        include: {
          usuario: {
            select: {
              id: true,
              nombre: true,
              usuario: true,
              personal: {
                select: {
                  codigo: true,
                  nombreCompleto: true,
                  area: true,
                  cargo: true,
                },
              },
            },
          },
          administrador: {
            select: {
              nombre: true,
            },
          },
          detalles: {
            include: {
              producto: {
                include: {
                  categoria: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      return res.json(solicitudes);

    } catch (error) {
      console.error("Error al listar solicitudes:", error);

      return res.status(500).json({
        mensaje: "Error al consultar las solicitudes.",
      });
    }
  }
);

// ======================================
// ADMIN: APROBAR SOLICITUD
// ======================================
router.patch(
  "/:id/aprobar",
  requireRole("ADMIN"),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { detalles, observacionAdmin } = req.body;

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          mensaje: "ID de solicitud inválido.",
        });
      }

      if (!Array.isArray(detalles) || detalles.length === 0) {
        return res.status(400).json({
          mensaje: "Debes indicar las cantidades aprobadas.",
        });
      }

      const cantidades = new Map();

      for (const item of detalles) {
        const detalleId = Number(item.detalleId);
        const cantidad = Number(item.cantidadAprobada);

        if (
          !Number.isInteger(detalleId) ||
          detalleId <= 0 ||
          !Number.isInteger(cantidad) ||
          cantidad < 0
        ) {
          return res.status(400).json({
            mensaje: "Las cantidades aprobadas deben ser números enteros mayores o iguales a cero.",
          });
        }

        if (cantidades.has(detalleId)) {
          return res.status(400).json({
            mensaje: "Hay detalles repetidos en la aprobación.",
          });
        }

        cantidades.set(detalleId, cantidad);
      }

      if (![...cantidades.values()].some((cantidad) => cantidad > 0)) {
        return res.status(400).json({
          mensaje: "Debes aprobar al menos una unidad.",
        });
      }

      const solicitud = await prisma.$transaction(async (tx) => {
        const existente = await tx.solicitud.findUnique({
          where: { id },
          include: {
            detalles: true,
          },
        });

        if (!existente) {
          throw new Error("SOLICITUD_NO_ENCONTRADA");
        }

        if (existente.estado !== "PENDIENTE") {
          throw new Error("SOLICITUD_NO_PENDIENTE");
        }

        if (cantidades.size !== existente.detalles.length) {
          throw new Error("DETALLES_INCOMPLETOS");
        }

        for (const detalle of existente.detalles) {
          if (!cantidades.has(detalle.id)) {
            throw new Error("DETALLES_INCOMPLETOS");
          }

          if (cantidades.get(detalle.id) > detalle.cantidadSolicitada) {
            throw new Error("CANTIDAD_SUPERIOR");
          }
        }

        const actualizacion = await tx.solicitud.updateMany({
          where: {
            id,
            estado: "PENDIENTE",
          },
          data: {
            estado: "APROBADA",
            administradorId: req.usuario.id,
            observacionAdmin: observacionAdmin?.trim() || null,
          },
        });

        if (actualizacion.count !== 1) {
          throw new Error("SOLICITUD_NO_PENDIENTE");
        }

        for (const [detalleId, cantidadAprobada] of cantidades) {
          await tx.detalleSolicitud.update({
            where: {
              id: detalleId,
            },
            data: {
              cantidadAprobada,
            },
          });
        }

        return tx.solicitud.findUnique({
          where: { id },
          include: {
            detalles: {
              include: {
                producto: true,
              },
            },
          },
        });
      });

      return res.json({
        mensaje: "Solicitud aprobada correctamente.",
        solicitud,
      });

    } catch (error) {
      if (error.message === "SOLICITUD_NO_ENCONTRADA") {
        return res.status(404).json({
          mensaje: "Solicitud no encontrada.",
        });
      }

      if (error.message === "SOLICITUD_NO_PENDIENTE") {
        return res.status(409).json({
          mensaje: "Esta solicitud ya fue atendida.",
        });
      }

      if (error.message === "DETALLES_INCOMPLETOS") {
        return res.status(400).json({
          mensaje: "Debes indicar la cantidad aprobada para cada producto.",
        });
      }

      if (error.message === "CANTIDAD_SUPERIOR") {
        return res.status(400).json({
          mensaje: "No puedes aprobar una cantidad superior a la solicitada.",
        });
      }

      console.error("Error al aprobar solicitud:", error);

      return res.status(500).json({
        mensaje: "Error al aprobar la solicitud.",
      });
    }
  }
);

// ======================================
// ADMIN: RECHAZAR SOLICITUD
// ======================================
router.patch(
  "/:id/rechazar",
  requireRole("ADMIN"),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { observacionAdmin } = req.body;

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          mensaje: "ID de solicitud inválido.",
        });
      }

      if (!observacionAdmin?.trim()) {
        return res.status(400).json({
          mensaje: "Debes indicar el motivo del rechazo.",
        });
      }

      const actualizacion = await prisma.solicitud.updateMany({
        where: {
          id,
          estado: "PENDIENTE",
        },
        data: {
          estado: "RECHAZADA",
          administradorId: req.usuario.id,
          observacionAdmin: observacionAdmin.trim(),
        },
      });

      if (actualizacion.count === 0) {
        const existe = await prisma.solicitud.findUnique({
          where: { id },
          select: { id: true },
        });

        return res.status(existe ? 409 : 404).json({
          mensaje: existe
            ? "Esta solicitud ya fue atendida."
            : "Solicitud no encontrada.",
        });
      }

      return res.json({
        mensaje: "Solicitud rechazada correctamente.",
      });

    } catch (error) {
      console.error("Error al rechazar solicitud:", error);

      return res.status(500).json({
        mensaje: "Error al rechazar la solicitud.",
      });
    }
  }
);

// ======================================
// ADMIN: REGISTRAR ENTREGA DE SOLICITUD
// ======================================
router.patch(
  "/:id/entregar",
  requireRole("ADMIN"),
  async (req, res) => {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          mensaje: "ID de solicitud inválido.",
        });
      }

      const resultado = await prisma.$transaction(async (tx) => {
        const solicitud = await tx.solicitud.findUnique({
          where: { id },
          include: {
            usuario: {
              select: {
                id: true,
                personalId: true,
              },
            },
            detalles: {
              include: {
                producto: true,
              },
            },
          },
        });

        if (!solicitud) {
          throw new Error("SOLICITUD_NO_ENCONTRADA");
        }

        if (solicitud.estado !== "APROBADA") {
          throw new Error("SOLICITUD_NO_APROBADA");
        }

        const detallesEntregables = solicitud.detalles.filter(
          (detalle) => Number(detalle.cantidadAprobada) > 0
        );

        if (detallesEntregables.length === 0) {
          throw new Error("SIN_CANTIDADES_APROBADAS");
        }

        // Cambiar el estado dentro de la transacción.
        // Si cualquier operación posterior falla, se revierte.
        const actualizacion = await tx.solicitud.updateMany({
          where: {
            id,
            estado: "APROBADA",
          },
          data: {
            estado: "ENTREGADA",
          },
        });

        if (actualizacion.count !== 1) {
          throw new Error("SOLICITUD_NO_APROBADA");
        }

        const movimientosCreados = [];

        for (const detalle of detallesEntregables) {
          const cantidad = detalle.cantidadAprobada;

          // Descontar solamente si el producto tiene stock suficiente.
          const descuento = await tx.producto.updateMany({
            where: {
              id: detalle.productoId,
              activo: true,
              stockActual: {
                gte: cantidad,
              },
            },
            data: {
              stockActual: {
                decrement: cantidad,
              },
            },
          });

          if (descuento.count !== 1) {
            throw new Error(
              `STOCK_INSUFICIENTE:${detalle.producto.nombre}`
            );
          }

          const productoActualizado = await tx.producto.findUnique({
            where: {
              id: detalle.productoId,
            },
            select: {
              stockActual: true,
            },
          });

          const stockNuevo = productoActualizado.stockActual;
          const stockAnterior = stockNuevo + cantidad;

          // Registrar movimiento de salida.
          const movimiento = await tx.movimiento.create({
            data: {
              tipo: "SALIDA",
              cantidad,
              stockAnterior,
              stockNuevo,
              observacion: `Entrega de solicitud N° ${id}`,
              documento: `SOL-${id}`,
              productoId: detalle.productoId,
              personalId: solicitud.usuario.personalId,
              usuarioId: req.usuario.id,
              detalleSolicitudId: detalle.id,
            },
          });

          movimientosCreados.push(movimiento);
        }

        return {
          id: solicitud.id,
          estado: "ENTREGADA",
          movimientos: movimientosCreados,
        };
      });

      return res.json({
        mensaje: "Entrega registrada correctamente. El inventario fue actualizado.",
        resultado,
      });

    } catch (error) {
      if (error.message === "SOLICITUD_NO_ENCONTRADA") {
        return res.status(404).json({
          mensaje: "Solicitud no encontrada.",
        });
      }

      if (error.message === "SOLICITUD_NO_APROBADA") {
        return res.status(409).json({
          mensaje: "La solicitud no está aprobada o ya fue entregada.",
        });
      }

      if (error.message === "SIN_CANTIDADES_APROBADAS") {
        return res.status(400).json({
          mensaje: "La solicitud no tiene cantidades aprobadas para entregar.",
        });
      }

      if (error.message?.startsWith("STOCK_INSUFICIENTE:")) {
        const nombreProducto = error.message.split(":")[1];

        return res.status(409).json({
          mensaje: `No hay stock suficiente del producto: ${nombreProducto}. No se realizó ningún descuento.`,
        });
      }

      console.error("Error al registrar entrega:", error);

      return res.status(500).json({
        mensaje: "Error al registrar la entrega.",
      });
    }
  }
);

export default router;
