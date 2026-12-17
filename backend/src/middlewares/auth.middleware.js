
import jwt from "jsonwebtoken";
import { prisma } from "../config/prisma.js";

// VERIFICAR SESIÓN Y ESTADO ACTUAL DEL USUARIO
export const authMiddleware = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        mensaje: "Debes iniciar sesión para continuar",
      });
    }

    const token = authorization.split(" ")[1];

    let datosToken;

    try {
      datosToken = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return res.status(401).json({
        mensaje: "Sesión inválida o expirada. Inicia sesión nuevamente.",
      });
    }

    // Consultar el estado actual de la cuenta en la base de datos
    const usuario = await prisma.usuario.findUnique({
      where: {
        id: Number(datosToken.id),
      },
      include: {
        personal: {
          select: {
            activo: true,
          },
        },
      },
    });

    if (!usuario || !usuario.activo) {
      return res.status(401).json({
        mensaje: "Tu cuenta está desactivada. Contacta al administrador.",
      });
    }

    // Si es PERSONAL, verificar también que su registro esté activo
    if (
      usuario.rol === "PERSONAL" &&
      (!usuario.personal || !usuario.personal.activo)
    ) {
      return res.status(401).json({
        mensaje: "Tu registro de personal está desactivado. Contacta al administrador.",
      });
    }

    // Usar los datos actuales de la base de datos
    req.usuario = {
      id: usuario.id,
      usuario: usuario.usuario,
      rol: usuario.rol,
      personalId: usuario.personalId,
    };

    next();
  } catch (error) {
    console.error("Error al verificar autenticación:", error);

    return res.status(500).json({
      mensaje: "Error al verificar la sesión",
    });
  }
};

// VERIFICAR EL ROL DEL USUARIO
export const requireRole = (...rolesPermitidos) => {
  return (req, res, next) => {
    if (!req.usuario || !rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({
        mensaje: "No tienes permisos para realizar esta acción",
      });
    }

    next();
  };
};
