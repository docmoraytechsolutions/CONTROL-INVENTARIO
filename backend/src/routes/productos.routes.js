
import { Router } from "express";
import { prisma } from "../config/prisma.js";

const router = Router();

// LISTAR PRODUCTOS
router.get("/", async (req, res) => {
  try {
    const { tipoInventario, buscar } = req.query;

    const productos = await prisma.producto.findMany({
      where: {
        activo: true,
        ...(tipoInventario ? { tipoInventario } : {}),
        ...(buscar
          ? {
              OR: [
                { nombre: { contains: buscar } },
                { codigo: { contains: buscar } },
              ],
            }
          : {}),
      },
      include: { categoria: true },
      orderBy: { nombre: "asc" },
    });

    res.json(productos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al listar productos" });
  }
});

// REGISTRAR PRODUCTO
router.post("/", async (req, res) => {
  try {
    const {
      codigo,
      nombre,
      descripcion,
      unidad,
      stockActual,
      stockMinimo,
      tipoInventario,
      categoriaId,
    } = req.body;

    if (!codigo?.trim() || !nombre?.trim() || !unidad || !tipoInventario || !categoriaId) {
      return res.status(400).json({ mensaje: "Completa los campos obligatorios" });
    }

    const cantidadInicial = Number(stockActual);
    const cantidadMinima = Number(stockMinimo);

    if (
      !Number.isInteger(cantidadInicial) || cantidadInicial < 0 ||
      !Number.isInteger(cantidadMinima) || cantidadMinima < 0
    ) {
      return res.status(400).json({ mensaje: "Los stocks deben ser números enteros mayores o iguales a cero" });
    }

    if (!["PAPELERIA", "CONSUMIBLES"].includes(tipoInventario)) {
      return res.status(400).json({ mensaje: "Tipo de inventario inválido" });
    }

    const categoria = await prisma.categoria.findUnique({
      where: { id: Number(categoriaId) },
    });

    if (!categoria || categoria.tipoInventario !== tipoInventario) {
      return res.status(400).json({ mensaje: "La categoría no corresponde al inventario seleccionado" });
    }

    const producto = await prisma.producto.create({
      data: {
        codigo: codigo.trim().toUpperCase(),
        nombre: nombre.trim(),
        descripcion: descripcion?.trim() || null,
        unidad,
        stockActual: cantidadInicial,
        stockMinimo: cantidadMinima,
        tipoInventario,
        categoriaId: Number(categoriaId),
      },
      include: { categoria: true },
    });

    res.status(201).json(producto);
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({ mensaje: "Ya existe un producto con ese código" });
    }

    console.error(error);
    res.status(500).json({ mensaje: "Error al registrar producto" });
  }
});
// EDITAR PRODUCTO
router.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    const {
      codigo,
      nombre,
      descripcion,
      unidad,
      stockActual,
      stockMinimo,
      tipoInventario,
      categoriaId,
    } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ mensaje: "ID de producto inválido" });
    }

    if (!codigo?.trim() || !nombre?.trim() || !unidad || !tipoInventario || !categoriaId) {
      return res.status(400).json({ mensaje: "Completa los campos obligatorios" });
    }

    const cantidadActual = Number(stockActual);
    const cantidadMinima = Number(stockMinimo);
    const idCategoria = Number(categoriaId);

    if (
      !Number.isInteger(cantidadActual) || cantidadActual < 0 ||
      !Number.isInteger(cantidadMinima) || cantidadMinima < 0
    ) {
      return res.status(400).json({
        mensaje: "Los stocks deben ser números enteros mayores o iguales a cero",
      });
    }

    const existente = await prisma.producto.findUnique({
      where: { id },
    });

    if (!existente || !existente.activo) {
      return res.status(404).json({ mensaje: "Producto no encontrado" });
    }

    const categoria = await prisma.categoria.findUnique({
      where: { id: idCategoria },
    });

    if (!categoria || categoria.tipoInventario !== tipoInventario) {
      return res.status(400).json({
        mensaje: "La categoría no corresponde al inventario seleccionado",
      });
    }

    const producto = await prisma.producto.update({
      where: { id },
      data: {
        codigo: codigo.trim().toUpperCase(),
        nombre: nombre.trim(),
        descripcion: descripcion?.trim() || null,
        unidad,
        stockActual: cantidadActual,
        stockMinimo: cantidadMinima,
        categoriaId: idCategoria,
      },
      include: {
        categoria: true,
      },
    });

    return res.json({
      mensaje: "Producto actualizado correctamente",
      producto,
    });

  } catch (error) {
    console.error("ERROR AL EDITAR PRODUCTO:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        mensaje: "Ya existe un producto con ese código",
      });
    }

    return res.status(500).json({
      mensaje: "Error al actualizar producto",
      detalle: error.message,
    });
  }
});

// ELIMINAR PRODUCTO DEFINITIVAMENTE
router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        mensaje: "ID de producto inválido",
      });
    }

    const producto = await prisma.producto.findUnique({
      where: { id },
    });

    if (!producto) {
      return res.status(404).json({
        mensaje: "Producto no encontrado",
      });
    }

    // Verificar si tiene movimientos registrados
    const movimientos = await prisma.movimiento.count({
      where: { productoId: id },
    });

    if (movimientos > 0) {
      return res.status(409).json({
        mensaje: "No se puede eliminar: el producto tiene movimientos registrados.",
      });
    }

    await prisma.producto.delete({
      where: { id },
    });

    return res.json({
      mensaje: "Producto eliminado definitivamente.",
    });

  } catch (error) {
    console.error("Error al eliminar producto:", error);

    return res.status(500).json({
      mensaje: "Error al eliminar producto.",
    });
  }
});

export default router;
