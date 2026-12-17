
import { useEffect, useState } from "react";
import {
  User,
  BriefcaseBusiness,
  Building2,
  ShieldCheck,
  UserRound,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import api from "../services/api";
import "./MiPerfil.css";

function MiPerfil() {
  const [usuario, setUsuario] = useState(
    JSON.parse(localStorage.getItem("usuario") || "null")
  );
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargarPerfil = async () => {
    try {
      setCargando(true);
      setError("");

      const respuesta = await api.get("/auth/perfil");
      setUsuario(respuesta.data);

      localStorage.setItem("usuario", JSON.stringify(respuesta.data));
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
          "No se pudieron cargar tus datos."
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarPerfil();
  }, []);

  if (cargando) {
    return (
      <div className="perfil-cargando">
        <RefreshCw size={25} className="perfil-girar" />
        <p>Cargando tu perfil...</p>
      </div>
    );
  }

  return (
    <div className="mi-perfil">
      <div className="perfil-header">
        <div>
          <span className="eyebrow">PORTAL DE PERSONAL</span>
          <h1>Mi perfil</h1>
          <p>Consulta tu información personal y de acceso al sistema.</p>
        </div>

        <button
          className="perfil-actualizar"
          onClick={cargarPerfil}
          disabled={cargando}
        >
          <RefreshCw size={16} />
          Actualizar
        </button>
      </div>

      {error && (
        <div className="perfil-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {!usuario ? (
        <div className="perfil-error">
          No se encontraron tus datos de usuario.
        </div>
      ) : (
        <>
          <div className="perfil-presentacion">
            <div className="perfil-avatar">
              <UserRound size={34} />
            </div>

            <div>
              <h2>
                {usuario.personal?.nombreCompleto ||
                  usuario.nombre ||
                  usuario.usuario}
              </h2>
              <p>{usuario.personal?.cargo || "Personal"}</p>
              <span className="perfil-rol">
                <ShieldCheck size={14} />
                {usuario.rol}
              </span>
            </div>
          </div>

          <div className="perfil-secciones">
            <section className="perfil-panel">
              <h3>
                <User size={19} />
                Información personal
              </h3>

              <div className="perfil-datos">
                <div>
                  <span>Nombre completo</span>
                  <strong>
                    {usuario.personal?.nombreCompleto || "No registrado"}
                  </strong>
                </div>

                <div>
                  <span>Código de personal</span>
                  <strong>
                    {usuario.personal?.codigo || "No registrado"}
                  </strong>
                </div>

                <div>
                  <span>Área</span>
                  <strong>
                    {usuario.personal?.area || "No registrada"}
                  </strong>
                </div>

                <div>
                  <span>Cargo</span>
                  <strong>
                    {usuario.personal?.cargo || "No registrado"}
                  </strong>
                </div>
              </div>
            </section>

            <section className="perfil-panel">
              <h3>
                <ShieldCheck size={19} />
                Información de cuenta
              </h3>

              <div className="perfil-datos">
                <div>
                  <span>Usuario de acceso</span>
                  <strong>{usuario.usuario || "No registrado"}</strong>
                </div>

                <div>
                  <span>Rol del sistema</span>
                  <strong>{usuario.rol || "No registrado"}</strong>
                </div>

                <div>
                  <span>Estado de cuenta</span>
                  <strong className="perfil-activo">
                    {usuario.activo ? "Activa" : "Inactiva"}
                  </strong>
                </div>
              </div>
            </section>
          </div>

          <div className="perfil-nota">
            <Building2 size={18} />
            <p>
              Si necesitas actualizar tus datos personales o laborales,
              comunícate con el administrador del sistema.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

export default MiPerfil;
