
import { useEffect, useState } from "react";
import {
  ClipboardList,
  Clock,
  CheckCircle,
  PackageCheck,
  RefreshCw,
  ArrowRight,
  AlertCircle,
} from "lucide-react";

import api from "../services/api";
import "./InicioPersonal.css";

function InicioPersonal({ usuario }) {
  const [solicitudes, setSolicitudes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargarResumen = async () => {
    try {
      setCargando(true);
      setError("");

      const respuesta = await api.get("/solicitudes/mis-solicitudes");
      setSolicitudes(respuesta.data);
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
          "No se pudo cargar el resumen de solicitudes."
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarResumen();
  }, []);

  const pendientes = solicitudes.filter(
    (s) => s.estado === "PENDIENTE"
  ).length;

  const aprobadas = solicitudes.filter(
    (s) => s.estado === "APROBADA"
  ).length;

  const entregadas = solicitudes.filter(
    (s) => s.estado === "ENTREGADA"
  ).length;

  const recientes = solicitudes.slice(0, 5);

  const fecha = (valor) => {
    if (!valor) return "—";

    return new Date(valor).toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="inicio-personal">
      <div className="inicio-personal-header">
        <div>
          <span className="eyebrow">PORTAL DE PERSONAL</span>
          <h1>
            ¡Hola,{" "}
            {usuario?.personal?.nombreCompleto ||
              usuario?.nombre ||
              usuario?.usuario}
            !
          </h1>
          <p>Este es el resumen de tu actividad en almacén.</p>
        </div>

        <button
          className="inicio-personal-actualizar"
          onClick={cargarResumen}
          disabled={cargando}
        >
          <RefreshCw size={16} />
          Actualizar
        </button>
      </div>

      {error && (
        <div className="inicio-personal-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="inicio-personal-tarjetas">
        <div className="inicio-personal-tarjeta">
          <div className="inicio-personal-icono azul">
            <ClipboardList size={23} />
          </div>
          <div>
            <span>Total de solicitudes</span>
            <strong>{cargando ? "—" : solicitudes.length}</strong>
          </div>
        </div>

        <div className="inicio-personal-tarjeta">
          <div className="inicio-personal-icono naranja">
            <Clock size={23} />
          </div>
          <div>
            <span>Pendientes</span>
            <strong>{cargando ? "—" : pendientes}</strong>
          </div>
        </div>

        <div className="inicio-personal-tarjeta">
          <div className="inicio-personal-icono verde">
            <CheckCircle size={23} />
          </div>
          <div>
            <span>Aprobadas</span>
            <strong>{cargando ? "—" : aprobadas}</strong>
          </div>
        </div>

        <div className="inicio-personal-tarjeta">
          <div className="inicio-personal-icono morado">
            <PackageCheck size={23} />
          </div>
          <div>
            <span>Entregadas</span>
            <strong>{cargando ? "—" : entregadas}</strong>
          </div>
        </div>
      </div>

      <div className="inicio-personal-panel">
        <div className="inicio-personal-panel-header">
          <div>
            <h2>Mis últimas solicitudes</h2>
            <p>Consulta tus solicitudes más recientes.</p>
          </div>
        </div>

        {cargando ? (
          <div className="inicio-personal-vacio">
            Cargando información...
          </div>
        ) : recientes.length === 0 ? (
          <div className="inicio-personal-vacio">
            <ClipboardList size={35} />
            <strong>Aún no tienes solicitudes</strong>
            <span>Cuando registres una solicitud aparecerá aquí.</span>
          </div>
        ) : (
          <div className="inicio-personal-tabla">
            <div className="inicio-personal-fila encabezado">
              <span>N.° solicitud</span>
              <span>Fecha</span>
              <span>Estado</span>
            </div>

            {recientes.map((solicitud) => (
              <div
                className="inicio-personal-fila"
                key={solicitud.id}
              >
                <strong>SOL-{solicitud.id}</strong>
                <span>{fecha(solicitud.createdAt)}</span>
                <span className={`estado-${solicitud.estado.toLowerCase()}`}>
                  {solicitud.estado}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default InicioPersonal;
