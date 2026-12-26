
import "dotenv/config";
import express from "express";
import cors from "cors";
import { prisma } from "./config/prisma.js";

import productosRoutes from "./routes/productos.routes.js";
import categoriasRoutes from "./routes/categorias.routes.js";
import movimientosRoutes from "./routes/movimientos.routes.js";
import personalRoutes from "./routes/personal.routes.js";
import authRoutes from "./routes/auth.routes.js";
import solicitudesRoutes from "./routes/solicitudes.routes.js";
const app = express();


app.use(cors({
  origin: [
    "http://localhost:5173",
    "https://control-inventario-acd.pages.dev",
    "https://localhost",
    "http://localhost",
    "capacitor://localhost",
    process.env.FRONTEND_URL
  ].filter(Boolean)
}));

app.use(express.json());

// RUTAS
app.use("/api/auth", authRoutes);
app.use("/api/productos", productosRoutes);
app.use("/api/categorias", categoriasRoutes);
app.use("/api/movimientos", movimientosRoutes);
app.use("/api/personal", personalRoutes);
app.use("/api/solicitudes", solicitudesRoutes);
app.get("/", (req, res) => {
  res.json({
    mensaje: "API del Sistema de Control de Inventario funcionando"
  });
});

app.get("/api/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      estado: "OK",
      baseDatos: "Conectada"
    });
  } catch (error) {
    res.status(500).json({
      estado: "ERROR",
      baseDatos: "Desconectada"
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor iniciado en http://localhost:${PORT}`);
});
