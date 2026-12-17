
import { useState } from "react";
import { LockKeyhole, User, Boxes, Eye, EyeOff } from "lucide-react";
import api from "../services/api";
import "./Login.css";

function Login({ onLogin }) {
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  const iniciarSesion = async (e) => {
    e.preventDefault();
    setError("");
    setCargando(true);

    try {
      const respuesta = await api.post("/auth/login", {
        usuario,
        password,
      });

      const { token, usuario: datosUsuario } = respuesta.data;

      localStorage.setItem("token", token);
      localStorage.setItem("usuario", JSON.stringify(datosUsuario));

      onLogin(datosUsuario);
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
        "No se pudo iniciar sesión. Inténtalo nuevamente."
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-brand">
          <div className="login-logo">
            <Boxes size={34} />
          </div>

          <h1>CONTROL DE INVENTARIO</h1>
          <p>Sistema de gestión de materiales</p>
        </div>

        <div className="login-heading">
          <h2>Bienvenido</h2>
          <p>Ingresa tus credenciales para continuar.</p>
        </div>

        <form onSubmit={iniciarSesion}>
          <label>Usuario</label>

          <div className="login-input">
            <User size={19} />
            <input
              type="text"
              placeholder="Ingresa tu usuario"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <label>Contraseña</label>

          <div className="login-input">
            <LockKeyhole size={19} />
            <input
              type={mostrarPassword ? "text" : "password"}
              placeholder="Ingresa tu contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              className="login-eye"
              onClick={() => setMostrarPassword(!mostrarPassword)}
            >
              {mostrarPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          {error && <div className="login-error">{error}</div>}

          <button
            type="submit"
            className="login-button"
            disabled={cargando}
          >
            {cargando ? "Ingresando..." : "Iniciar sesión"}
          </button>
        </form>

        <div className="login-footer">
          Sistema de Control de Inventario
        </div>
      </div>
    </div>
  );
}

export default Login;
