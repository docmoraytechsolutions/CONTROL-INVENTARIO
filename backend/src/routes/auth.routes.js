
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../config/prisma.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const router = Router();

// INICIAR SESIÓN
router.post("/login", async (req, res) => {
  try {
    const { usuario, password } = req.body;

    if (!usuario?.trim() || !password) {
      return res.status(400).json({
        mensaje: "Ingresa tu usuario y contraseña",
      });
    }

    const cuenta = await prisma.usuario.findUnique({
      where: { usuario: usuario.trim() },
      include: {
        personal: {
          select: {
            id: true,
            codigo: true,
            nombreCompleto: true,
            area: true,
            cargo: true,
            activo: true,
          },
        },
      },
    });

    if (!cuenta || !cuenta.activo) {
      return res.status(401).json({
        mensaje: "Usuario o contraseña incorrectos",
      });
    }

    const passwordValido = await bcrypt.compare(
      password,
      cuenta.passwordHash
    );

    if (!passwordValido) {
      return res.status(401).json({
        mensaje: "Usuario o contraseña incorrectos",
      });
    }

    // VALIDAR QUE EL EMPLEADO ESTÉ ACTIVO
    if (cuenta.rol === "PERSONAL") {
      if (!cuenta.personal || !cuenta.personal.activo) {
        return res.status(403).json({
          mensaje:
            "Tu cuenta no tiene un trabajador activo asociado. Contacta al administrador.",
        });
      }
    }

    const token = jwt.sign(
      {
        id: cuenta.id,
        usuario: cuenta.usuario,
        rol: cuenta.rol,
        personalId: cuenta.personalId,
      },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    return res.json({
      mensaje: "Inicio de sesión correcto",
      token,
      usuario: {
        id: cuenta.id,
        nombre: cuenta.nombre,
        usuario: cuenta.usuario,
        rol: cuenta.rol,
        personalId: cuenta.personalId,
        personal: cuenta.personal
          ? {
              id: cuenta.personal.id,
              codigo: cuenta.personal.codigo,
              nombreCompleto: cuenta.personal.nombreCompleto,
              area: cuenta.personal.area,
              cargo: cuenta.personal.cargo,
            }
          : null,
      },
    });
  } catch (error) {
    console.error("Error en login:", error);

    return res.status(500).json({
      mensaje: "Error interno al iniciar sesión",
    });
  }
});

// OBTENER PERFIL DEL USUARIO AUTENTICADO
router.get("/perfil", authMiddleware, async (req, res) => {
  try {
    const usuario = await prisma.usuario.findUnique({
      where: {
        id: req.usuario.id,
      },
      select: {
        id: true,
        nombre: true,
        usuario: true,
        rol: true,
        activo: true,
        personal: {
          select: {
            id: true,
            codigo: true,
            nombreCompleto: true,
            area: true,
            cargo: true,
            activo: true,
          },
        },
      },
    });

    if (!usuario) {
      return res.status(404).json({
        mensaje: "No se encontró tu cuenta de usuario.",
      });
    }

    return res.json(usuario);
  } catch (error) {
    console.error("Error al obtener perfil:", error);

    return res.status(500).json({
      mensaje: "Error interno al obtener tu perfil.",
    });
  }
});

export default router;
