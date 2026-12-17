import "dotenv/config";
import mariadb from "mariadb";
import fs from "node:fs";

async function probarConexion() {
  let conexion;

  try {
    conexion = await mariadb.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      ssl: {
        ca: fs.readFileSync("C:/xampp/mysql/cert/ca.pem", "utf8"),
        rejectUnauthorized: true,
      },
    });

    console.log("CONEXIÓN CORRECTA CON TIDB CLOUD");
  } catch (error) {
    console.error("ERROR DE CONEXIÓN:", error.message);
  } finally {
    if (conexion) await conexion.end();
  }
}

probarConexion();