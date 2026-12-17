
import { useEffect, useState } from "react";
import {
  ClipboardList,
  RefreshCw,
  CheckCircle,
  XCircle,
  PackageCheck,
  AlertCircle,
  Eye,
  X,
   Search,
  Clock,
  History,
   ChevronLeft,
  ChevronRight,
} from "lucide-react";

import api from "../services/api";
import "./SolicitudesAdmin.css";

function SolicitudesAdmin() {
  const [solicitudes, setSolicitudes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(null);
  const [error, setError] = useState("");
  const [observaciones, setObservaciones] = useState({});
  const [cantidades, setCantidades] = useState({});
  const [solicitudDetalle, setSolicitudDetalle] = useState(null);
    const [busquedaHistorial, setBusquedaHistorial] = useState("");
    const [estadoHistorial, setEstadoHistorial] = useState("TODOS");
    const [fechaDesde, setFechaDesde] = useState("");
    const [fechaHasta, setFechaHasta] = useState("");
    // PAGINACIÓN DEL HISTORIAL
    const [porPagina, setPorPagina] = useState(10);
    const [paginaActual, setPaginaActual] = useState(1);
  const cargarSolicitudes = async () => {
    try {
      setCargando(true);
      setError("");

      const respuesta = await api.get("/solicitudes");
      const lista = Array.isArray(respuesta.data) ? respuesta.data : [];

      setSolicitudes(lista);

      const cantidadesIniciales = {};

      lista.forEach((solicitud) => {
        solicitud.detalles.forEach((detalle) => {
          cantidadesIniciales[detalle.id] =
            detalle.cantidadAprobada ?? detalle.cantidadSolicitada;
        });
      });

      setCantidades(cantidadesIniciales);
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
          "No se pudieron cargar las solicitudes."
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarSolicitudes();
  }, []);
useEffect(() => {
  setPaginaActual(1);
}, [
  busquedaHistorial,
  estadoHistorial,
  fechaDesde,
  fechaHasta,
  porPagina,
]);
  const cambiarCantidad = (detalleId, valor) => {
    setCantidades((actuales) => ({
      ...actuales,
      [detalleId]: valor,
    }));
  };

  const cambiarObservacion = (solicitudId, valor) => {
    setObservaciones((actuales) => ({
      ...actuales,
      [solicitudId]: valor,
    }));
  };

  const aprobarSolicitud = async (solicitud) => {
    const detalles = solicitud.detalles.map((detalle) => ({
      detalleId: detalle.id,
      cantidadAprobada: Number(cantidades[detalle.id]),
    }));

    const cantidadesInvalidas = detalles.some(
      (detalle, index) =>
        !Number.isInteger(detalle.cantidadAprobada) ||
        detalle.cantidadAprobada < 0 ||
        detalle.cantidadAprobada >
          solicitud.detalles[index].cantidadSolicitada
    );

    if (cantidadesInvalidas) {
      alert("Verifica las cantidades aprobadas.");
      return;
    }

    if (!detalles.some((detalle) => detalle.cantidadAprobada > 0)) {
      alert("Debes aprobar al menos una unidad.");
      return;
    }

    try {
      setProcesando(solicitud.id);

      await api.patch(`/solicitudes/${solicitud.id}/aprobar`, {
        detalles,
        observacionAdmin: observaciones[solicitud.id] || "",
      });

      alert("Solicitud aprobada correctamente.");
      await cargarSolicitudes();
    } catch (err) {
      alert(
        err.response?.data?.mensaje ||
          "No se pudo aprobar la solicitud."
      );
    } finally {
      setProcesando(null);
    }
  };

  const rechazarSolicitud = async (solicitud) => {
    const motivo = observaciones[solicitud.id]?.trim();

    if (!motivo) {
      alert("Escribe el motivo del rechazo.");
      return;
    }

    if (!window.confirm("¿Deseas rechazar esta solicitud?")) {
      return;
    }

    try {
      setProcesando(solicitud.id);

      await api.patch(`/solicitudes/${solicitud.id}/rechazar`, {
        observacionAdmin: motivo,
      });

      alert("Solicitud rechazada correctamente.");
      await cargarSolicitudes();
    } catch (err) {
      alert(
        err.response?.data?.mensaje ||
          "No se pudo rechazar la solicitud."
      );
    } finally {
      setProcesando(null);
    }
  };

  const registrarEntrega = async (solicitud) => {
    if (
      !window.confirm(
        `¿Confirmas la entrega de los materiales de la solicitud N° ${solicitud.id}?`
      )
    ) {
      return;
    }

    try {
      setProcesando(solicitud.id);

      await api.patch(`/solicitudes/${solicitud.id}/entregar`);

      alert("Entrega registrada. El inventario fue actualizado.");
      setSolicitudDetalle(null);
      await cargarSolicitudes();
    } catch (err) {
      alert(
        err.response?.data?.mensaje ||
          "No se pudo registrar la entrega."
      );
    } finally {
      setProcesando(null);
    }
  };

  const formatoFecha = (fecha) => {
    if (!fecha) return "—";

    return new Date(fecha).toLocaleString("es-PE", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const nombrePersonal = (solicitud) =>
    solicitud.usuario?.personal?.nombreCompleto ||
    solicitud.usuario?.nombre ||
    "Personal";

  const pendientesRevision = solicitudes.filter(
    (s) => s.estado === "PENDIENTE"
  );

  const historial = solicitudes.filter(
    (s) => s.estado !== "PENDIENTE"
  );
const historialFiltrado = historial.filter((solicitud) => {
  const texto = busquedaHistorial.trim().toLowerCase();

  const nombre = nombrePersonal(solicitud).toLowerCase();
  const codigo = (
    solicitud.usuario?.personal?.codigo || ""
  ).toLowerCase();

  const numero = String(solicitud.id);

  const coincideBusqueda =
    !texto ||
    nombre.includes(texto) ||
    codigo.includes(texto) ||
    numero.includes(texto);

  const coincideEstado =
    estadoHistorial === "TODOS" ||
    solicitud.estado === estadoHistorial;

  const fechaSolicitud = new Date(solicitud.createdAt);
  const fechaSolicitudDia = new Date(
    fechaSolicitud.getFullYear(),
    fechaSolicitud.getMonth(),
    fechaSolicitud.getDate()
  );

  const desde = fechaDesde
    ? new Date(`${fechaDesde}T00:00:00`)
    : null;

  const hasta = fechaHasta
    ? new Date(`${fechaHasta}T23:59:59.999`)
    : null;

  const coincideDesde =
    !desde || fechaSolicitudDia >= desde;

  const coincideHasta =
    !hasta || fechaSolicitudDia <= hasta;

  return (
    coincideBusqueda &&
    coincideEstado &&
    coincideDesde &&
    coincideHasta
  );
});

const limpiarFiltrosHistorial = () => {
  setBusquedaHistorial("");
  setEstadoHistorial("TODOS");
  setFechaDesde("");
  setFechaHasta("");
};
// PAGINACIÓN
const totalSolicitudes = historialFiltrado.length;

const totalPaginas = Math.max(
  1,
  Math.ceil(totalSolicitudes / porPagina)
);
const paginaSegura = Math.min(paginaActual, totalPaginas);
const indiceInicial = (paginaSegura - 1) * porPagina;
const indiceFinal = Math.min(
  indiceInicial + porPagina,
  totalSolicitudes
);
const historialPagina = historialFiltrado.slice(
  indiceInicial,
  indiceFinal
);
  const pendientesEntrega = solicitudes.filter(
    (s) => s.estado === "APROBADA"
  ).length;

  const totalProductos = (solicitud) =>
    solicitud.detalles.reduce(
      (total, detalle) => total + detalle.cantidadSolicitada,
      0
    );

  const textoEstado = {
    APROBADA: "Aprobada",
    RECHAZADA: "Rechazada",
    ENTREGADA: "Entregada",
  };

  if (cargando) {
    return (
      <div className="solicitudes-cargando">
        <RefreshCw className="girando" size={25} />
        <span>Cargando solicitudes...</span>
      </div>
    );
  }

  return (
    <div className="solicitudes-admin">
      <div className="solicitudes-encabezado">
        <div>
          <span className="eyebrow">GESTIÓN DE INVENTARIO</span>
          <h1>Solicitudes de materiales</h1>
          <p>
            Revisa las solicitudes pendientes y consulta el historial
            de movimientos del personal.
          </p>
        </div>

        <button
          className="solicitudes-actualizar"
          onClick={cargarSolicitudes}
          disabled={cargando}
        >
          <RefreshCw size={17} />
          Actualizar
        </button>
      </div>

      <div className="solicitudes-resumen">
        <div className="solicitud-resumen-card">
          <ClipboardList size={22} />
          <div>
            <span>Total de solicitudes</span>
            <strong>{solicitudes.length}</strong>
          </div>
        </div>

        <div className="solicitud-resumen-card pendiente">
          <AlertCircle size={22} />
          <div>
            <span>Por revisar</span>
            <strong>{pendientesRevision.length}</strong>
          </div>
        </div>

        <div className="solicitud-resumen-card aprobada">
          <PackageCheck size={22} />
          <div>
            <span>Pendientes de entrega</span>
            <strong>{pendientesEntrega}</strong>
          </div>
        </div>
      </div>

      {error && (
        <div className="solicitudes-error">
          <AlertCircle size={18} />
          {error}
          <button onClick={cargarSolicitudes}>Reintentar</button>
        </div>
      )}

      {/* SOLICITUDES PENDIENTES DE REVISIÓN */}

      <section className="solicitudes-seccion">
        <div className="solicitudes-seccion-titulo">
          <div>
            <span className="eyebrow">GESTIÓN ACTUAL</span>
            <h2>
              <Clock size={21} />
              Pendientes de revisión
            </h2>
            <p>Solicitudes que esperan aprobación o rechazo.</p>
          </div>

          <span className="solicitudes-contador">
            {pendientesRevision.length}
          </span>
        </div>

        {pendientesRevision.length === 0 ? (
          <div className="solicitudes-vacias">
            <CheckCircle size={38} />
            <strong>No hay solicitudes pendientes</strong>
            <span>
              Cuando el personal envíe una solicitud, aparecerá aquí.
            </span>
          </div>
        ) : (
          <div className="solicitudes-lista">
            {pendientesRevision.map((solicitud) => (
              <article
                className="solicitud-admin-card"
                key={solicitud.id}
              >
                <div className="solicitud-admin-top">
                  <div>
                    <span className="solicitud-numero">
                      SOLICITUD N.° {solicitud.id}
                    </span>
                    <h3>{nombrePersonal(solicitud)}</h3>
                    <p>
                      {solicitud.usuario?.personal?.area || "Sin área"} ·{" "}
                      {formatoFecha(solicitud.createdAt)}
                    </p>
                    <small>
                      Código: {solicitud.usuario?.personal?.codigo || "—"}
                    </small>
                  </div>

                  <span className="solicitud-estado pendiente">
                    PENDIENTE
                  </span>
                </div>

                {solicitud.observacion && (
                  <div className="solicitud-observacion">
                    <strong>Observación del solicitante:</strong>
                    <p>{solicitud.observacion}</p>
                  </div>
                )}

                <div className="solicitud-detalles">
                  <h4>Materiales solicitados</h4>

                  <div className="solicitud-tabla-contenedor">
                    <table className="solicitud-tabla">
                      <thead>
                        <tr>
                          <th>Producto</th>
                          <th>Inventario</th>
                          <th>Solicitado</th>
                          <th>Aprobado</th>
                        </tr>
                      </thead>

                      <tbody>
                        {solicitud.detalles.map((detalle) => (
                          <tr key={detalle.id}>
                            <td>
                              <strong>{detalle.producto.nombre}</strong>
                              <small>{detalle.producto.codigo}</small>
                            </td>

                            <td>
                              {detalle.producto.tipoInventario === "PAPELERIA"
                                ? "Papelería"
                                : "Consumibles"}
                            </td>

                            <td>
                              {detalle.cantidadSolicitada}{" "}
                              {detalle.producto.unidad}
                            </td>

                            <td>
                              <input
                                type="number"
                                min="0"
                                max={detalle.cantidadSolicitada}
                                value={cantidades[detalle.id] ?? ""}
                                onChange={(e) =>
                                  cambiarCantidad(
                                    detalle.id,
                                    e.target.value
                                  )
                                }
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="solicitud-admin-acciones">
                  <textarea
                    placeholder="Observaciones para el personal (opcional al aprobar y obligatorio al rechazar)"
                    value={observaciones[solicitud.id] || ""}
                    onChange={(e) =>
                      cambiarObservacion(solicitud.id, e.target.value)
                    }
                  />

                  <div>
                    <button
                      className="solicitud-btn-rechazar"
                      onClick={() => rechazarSolicitud(solicitud)}
                      disabled={procesando === solicitud.id}
                    >
                      <XCircle size={17} />
                      Rechazar
                    </button>

                    <button
                      className="solicitud-btn-aprobar"
                      onClick={() => aprobarSolicitud(solicitud)}
                      disabled={procesando === solicitud.id}
                    >
                      <CheckCircle size={17} />
                      {procesando === solicitud.id
                        ? "Procesando..."
                        : "Aprobar solicitud"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* HISTORIAL RESUMIDO */}

      <section className="solicitudes-seccion solicitudes-historial">
        <div className="solicitudes-seccion-titulo">
          <div>
            <span className="eyebrow">CONSULTAS ANTERIORES</span>
            <h2>
              <History size={21} />
              Historial de solicitudes
            </h2>
            <p>
              Revisa las solicitudes procesadas y consulta sus detalles.
            </p>
          </div>

          <span className="solicitudes-contador">
            {historial.length}
          </span>
        </div>
        <div className="historial-filtros">
        <div className="historial-buscador">
            <Search size={18} />
            <input
            type="text"
            placeholder="Buscar por solicitud, personal o código..."
            value={busquedaHistorial}
            onChange={(e) => setBusquedaHistorial(e.target.value)}
            />
        </div>

        <div className="historial-filtro-campo">
            <label>Estado</label>
            <select
            value={estadoHistorial}
            onChange={(e) => setEstadoHistorial(e.target.value)}
            >
            <option value="TODOS">Todos los estados</option>
            <option value="APROBADA">Aprobadas</option>
            <option value="RECHAZADA">Rechazadas</option>
            <option value="ENTREGADA">Entregadas</option>
            </select>
        </div>

        <div className="historial-filtro-campo">
            <label>Desde</label>
            <input
            type="date"
            value={fechaDesde}
            max={fechaHasta || undefined}
            onChange={(e) => setFechaDesde(e.target.value)}
            />
        </div>

        <div className="historial-filtro-campo">
            <label>Hasta</label>
            <input
            type="date"
            value={fechaHasta}
            min={fechaDesde || undefined}
            onChange={(e) => setFechaHasta(e.target.value)}
            />
        </div>

        <button
            className="historial-limpiar"
            onClick={limpiarFiltrosHistorial}
        >
            <X size={15} />
            Limpiar
        </button>
        </div>

        <p className="historial-resultados">
        Mostrando {historialFiltrado.length} de {historial.length} solicitudes
        </p>
        {historial.length === 0 ? (
            <div className="solicitudes-vacias">
                <History size={38} />
                <strong>Aún no hay solicitudes en el historial</strong>
                <span>Las solicitudes procesadas aparecerán aquí.</span>
            </div>
            ) : historialFiltrado.length === 0 ? (
            <div className="solicitudes-vacias">
                <Search size={35} />
                <strong>No se encontraron solicitudes</strong>
                <span>Prueba modificando los filtros de búsqueda.</span>
            </div>
            ) : (
            <div className="historial-solicitudes-lista">
                {historialPagina.map((solicitud) => (
              <article
                className="historial-solicitud-card"
                key={solicitud.id}
              >
                <div className="historial-solicitud-info">
                  <span className="solicitud-numero">
                    SOLICITUD N.° {solicitud.id}
                  </span>

                  <strong>{nombrePersonal(solicitud)}</strong>

                  <span>
                    {formatoFecha(solicitud.createdAt)}
                  </span>
                </div>

                <div className="historial-solicitud-resumen">
                  <span>
                    {solicitud.detalles.length} productos
                  </span>
                  <span>
                    {totalProductos(solicitud)} unidades solicitadas
                  </span>
                </div>

                <span
                  className={`solicitud-estado ${solicitud.estado.toLowerCase()}`}
                >
                  {textoEstado[solicitud.estado] || solicitud.estado}
                </span>

                <div className="historial-solicitud-acciones">
                  <button
                    className="historial-btn-ver"
                    onClick={() => setSolicitudDetalle(solicitud)}
                  >
                    <Eye size={16} />
                    Ver detalles
                  </button>

                  {solicitud.estado === "APROBADA" && (
                    <button
                      className="solicitud-btn-entregar"
                      onClick={() => registrarEntrega(solicitud)}
                      disabled={procesando === solicitud.id}
                    >
                      <PackageCheck size={17} />
                      {procesando === solicitud.id
                        ? "Procesando..."
                        : "Registrar entrega"}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
        {/* PAGINACIÓN DEL HISTORIAL */}
        <div className="solicitudes-paginacion">
        <div className="paginacion-info">
            <span>Mostrar</span>

            <select
            value={porPagina}
            onChange={(e) => setPorPagina(Number(e.target.value))}
            >
            <option value={10}>10</option>
            <option value={20}>20</option>
            </select>

            <span>por página</span>
        </div>

        <div className="paginacion-derecha">
            <span className="paginacion-contador">
            {totalSolicitudes === 0
                ? "0 solicitudes"
                : `Mostrando ${indiceInicial + 1}-${indiceFinal} de ${totalSolicitudes}`}
            </span>

            <div className="paginacion-botones">
            <button
                type="button"
                disabled={paginaSegura <= 1}
                onClick={() =>
                setPaginaActual((actual) => Math.max(1, actual - 1))
                }
            >
                <ChevronLeft size={18} />
                Anterior
            </button>

            <span className="pagina-numero">
                {paginaSegura} / {totalPaginas}
            </span>

            <button
                type="button"
                disabled={paginaSegura >= totalPaginas}
                onClick={() =>
                setPaginaActual((actual) =>
                    Math.min(totalPaginas, actual + 1)
                )
                }
            >
                Siguiente
                <ChevronRight size={18} />
            </button>
            </div>
        </div>
        </div>
      </section>

      {/* MODAL DE DETALLES DEL HISTORIAL */}

      {solicitudDetalle && (
        <div
          className="historial-modal-overlay"
          onClick={() => setSolicitudDetalle(null)}
        >
          <div
            className="historial-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="historial-modal-header">
              <div>
                <span className="eyebrow">DETALLE DE SOLICITUD</span>
                <h2>Solicitud N.° {solicitudDetalle.id}</h2>
                <p>{nombrePersonal(solicitudDetalle)}</p>
              </div>

              <button
                className="historial-modal-cerrar"
                onClick={() => setSolicitudDetalle(null)}
                aria-label="Cerrar"
              >
                <X size={21} />
              </button>
            </div>

            <div className="historial-modal-datos">
              <div>
                <span>Personal</span>
                <strong>{nombrePersonal(solicitudDetalle)}</strong>
              </div>

              <div>
                <span>Código</span>
                <strong>
                  {solicitudDetalle.usuario?.personal?.codigo || "—"}
                </strong>
              </div>

              <div>
                <span>Área</span>
                <strong>
                  {solicitudDetalle.usuario?.personal?.area || "Sin área"}
                </strong>
              </div>

              <div>
                <span>Fecha de solicitud</span>
                <strong>{formatoFecha(solicitudDetalle.createdAt)}</strong>
              </div>

              <div>
                <span>Estado</span>
                <strong>{textoEstado[solicitudDetalle.estado]}</strong>
              </div>

              <div>
                <span>Atendido por</span>
                <strong>
                  {solicitudDetalle.administrador?.nombre || "—"}
                </strong>
              </div>
            </div>

            <div className="historial-modal-tabla">
              <h3>Detalle de materiales</h3>

              <div className="solicitud-tabla-contenedor">
                <table className="solicitud-tabla">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Código</th>
                      <th>Inventario</th>
                      <th>Solicitado</th>
                      <th>Aprobado</th>
                    </tr>
                  </thead>

                  <tbody>
                    {solicitudDetalle.detalles.map((detalle) => (
                      <tr key={detalle.id}>
                        <td>
                          <strong>{detalle.producto.nombre}</strong>
                        </td>
                        <td>{detalle.producto.codigo}</td>
                        <td>
                          {detalle.producto.tipoInventario === "PAPELERIA"
                            ? "Papelería"
                            : "Consumibles"}
                        </td>
                        <td>
                          {detalle.cantidadSolicitada}{" "}
                          {detalle.producto.unidad}
                        </td>
                        <td>
                          {detalle.cantidadAprobada ?? "—"}{" "}
                          {detalle.cantidadAprobada !== null
                            ? detalle.producto.unidad
                            : ""}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {solicitudDetalle.observacion && (
              <div className="historial-modal-observacion">
                <strong>Observación del solicitante</strong>
                <p>{solicitudDetalle.observacion}</p>
              </div>
            )}

            {solicitudDetalle.observacionAdmin && (
              <div className="historial-modal-observacion admin">
                <strong>Respuesta de almacén</strong>
                <p>{solicitudDetalle.observacionAdmin}</p>
              </div>
            )}

            <div className="historial-modal-footer">
              <button
                onClick={() => setSolicitudDetalle(null)}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SolicitudesAdmin;
