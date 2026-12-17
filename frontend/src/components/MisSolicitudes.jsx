
import { useEffect, useState } from "react";
import {
  ClipboardList,
  RefreshCw,
  AlertCircle,
  Package,
  Clock,
  CheckCircle,
  XCircle,
  PackageCheck,
  Pencil,
  Plus,
  Minus,
  Trash2,
  Send,
  X,
  Search,
} from "lucide-react";

import api from "../services/api";
import "./MisSolicitudes.css";

function MisSolicitudes() {
  const [solicitudes, setSolicitudes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [solicitudEditando, setSolicitudEditando] = useState(null);
  const [productosDisponibles, setProductosDisponibles] = useState([]);
  const [carrito, setCarrito] = useState([]);
  const [observacionEditada, setObservacionEditada] = useState("");
  const [busquedaProducto, setBusquedaProducto] = useState("");
  const [tipoInventarioEditor, setTipoInventarioEditor] = useState("PAPELERIA");
  const [cargandoProductos, setCargandoProductos] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorEditor, setErrorEditor] = useState("");
  const [mensaje, setMensaje] = useState("");
const [busquedaHistorial, setBusquedaHistorial] = useState("");
const [estadoHistorial, setEstadoHistorial] = useState("TODOS");
const [fechaDesde, setFechaDesde] = useState("");
const [fechaHasta, setFechaHasta] = useState("");
const [solicitudDetalle, setSolicitudDetalle] = useState(null);
  const cargarSolicitudes = async () => {
    try {
      setCargando(true);
      setError("");

      const respuesta = await api.get("/solicitudes/mis-solicitudes");
      setSolicitudes(respuesta.data);
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
          "No se pudieron cargar tus solicitudes."
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarSolicitudes();
  }, []);

  const fecha = (valor) => {
    if (!valor) return "—";

    return new Date(valor).toLocaleString("es-PE", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const estadoInfo = {
    PENDIENTE: {
      texto: "Pendiente",
      clase: "pendiente",
      icono: Clock,
    },
    APROBADA: {
      texto: "Aprobada",
      clase: "aprobada",
      icono: CheckCircle,
    },
    RECHAZADA: {
      texto: "Rechazada",
      clase: "rechazada",
      icono: XCircle,
    },
    ENTREGADA: {
      texto: "Entregada",
      clase: "entregada",
      icono: PackageCheck,
    },
  };

  const abrirEditor = async (solicitud) => {
    try {
      setErrorEditor("");
      setMensaje("");
      setSolicitudEditando(solicitud.id);
      setObservacionEditada(solicitud.observacion || "");
      setBusquedaProducto("");
      setTipoInventarioEditor("PAPELERIA");

      setCarrito(
        solicitud.detalles.map((detalle) => ({
          productoId: detalle.productoId,
          nombre: detalle.producto?.nombre || "",
          codigo: detalle.producto?.codigo || "",
          categoria: detalle.producto?.categoria?.nombre || "",
          cantidad: detalle.cantidadSolicitada,
        }))
      );

      setCargandoProductos(true);

      const respuesta = await api.get("/productos");
      setProductosDisponibles(respuesta.data);
    } catch (err) {
      setErrorEditor(
        err.response?.data?.mensaje ||
          "No se pudieron cargar los productos."
      );
    } finally {
      setCargandoProductos(false);
    }
  };

  const cerrarEditor = () => {
    if (enviando) return;

    setSolicitudEditando(null);
    setCarrito([]);
    setObservacionEditada("");
    setBusquedaProducto("");
    setErrorEditor("");
  };

  const agregarProducto = (producto) => {
    setErrorEditor("");

    setCarrito((actual) => {
      const existente = actual.find(
        (item) => item.productoId === producto.id
      );

      if (existente) {
        return actual.map((item) =>
          item.productoId === producto.id
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        );
      }

      return [
        ...actual,
        {
          productoId: producto.id,
          nombre: producto.nombre,
          codigo: producto.codigo,
          categoria: producto.categoria?.nombre || "",
          cantidad: 1,
        },
      ];
    });
  };

  const cambiarCantidad = (productoId, cantidad) => {
    const valor = Number(cantidad);

    if (!Number.isInteger(valor) || valor < 1) return;

    setCarrito((actual) =>
      actual.map((item) =>
        item.productoId === productoId
          ? { ...item, cantidad: valor }
          : item
      )
    );
  };

  const eliminarProducto = (productoId) => {
    setCarrito((actual) =>
      actual.filter((item) => item.productoId !== productoId)
    );
  };

  const reenviarSolicitud = async () => {
    try {
      setErrorEditor("");
      setMensaje("");

      if (carrito.length === 0) {
        setErrorEditor("Agrega al menos un producto.");
        return;
      }

      if (
        carrito.some(
          (item) =>
            !Number.isInteger(Number(item.cantidad)) ||
            Number(item.cantidad) <= 0
        )
      ) {
        setErrorEditor("Verifica las cantidades de los productos.");
        return;
      }

      setEnviando(true);

      await api.patch(
        `/solicitudes/${solicitudEditando}/reenviar`,
        {
          productos: carrito.map((item) => ({
            productoId: item.productoId,
            cantidad: item.cantidad,
          })),
          observacion: observacionEditada,
        }
      );

      setMensaje("Solicitud corregida y reenviada correctamente.");
      setSolicitudEditando(null);
      setCarrito([]);
      setObservacionEditada("");

      await cargarSolicitudes();
    } catch (err) {
      setErrorEditor(
        err.response?.data?.mensaje ||
          "No se pudo reenviar la solicitud."
      );
    } finally {
      setEnviando(false);
    }
  };
const solicitudesPendientes = solicitudes.filter(
  (solicitud) => solicitud.estado === "PENDIENTE"
);

const historialSolicitudes = solicitudes.filter(
  (solicitud) => solicitud.estado !== "PENDIENTE"
);

const historialFiltrado = historialSolicitudes.filter((solicitud) => {
  const texto = busquedaHistorial.toLowerCase().trim();

  const coincideBusqueda =
    !texto ||
    String(solicitud.id).includes(texto) ||
    solicitud.detalles?.some(
      (detalle) =>
        detalle.producto?.nombre?.toLowerCase().includes(texto) ||
        detalle.producto?.codigo?.toLowerCase().includes(texto)
    );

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

  const coincideDesde = !desde || fechaSolicitud >= desde;
  const coincideHasta = !hasta || fechaSolicitud <= hasta;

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
  const productosFiltrados = productosDisponibles.filter((producto) => {
    const texto = busquedaProducto.toLowerCase();

    return (
      producto.tipoInventario === tipoInventarioEditor &&
      (
        producto.nombre?.toLowerCase().includes(texto) ||
        producto.codigo?.toLowerCase().includes(texto)
      )
    );
  });

  return (
    <div className="mis-solicitudes">
      <div className="mis-solicitudes-header">
        <div>
          <span className="eyebrow">PORTAL DE PERSONAL</span>
          <h1>Mis solicitudes</h1>
          <p>Consulta el estado y detalle de tus solicitudes de almacén.</p>
        </div>

        <button
          className="btn-actualizar-solicitudes"
          onClick={cargarSolicitudes}
          disabled={cargando}
        >
          <RefreshCw size={17} />
          Actualizar
        </button>
      </div>

      {error && (
        <div className="alerta-solicitudes">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {mensaje && (
        <div className="solicitud-mensaje-exito">
          <CheckCircle size={18} />
          {mensaje}
        </div>
      )}

      {cargando ? (
        <div className="solicitudes-vacio">
          <RefreshCw className="icono-cargando" size={28} />
          <p>Cargando tus solicitudes...</p>
        </div>
      ) : solicitudes.length === 0 ? (
        <div className="solicitudes-vacio">
          <ClipboardList size={42} />
          <h3>Aún no tienes solicitudes</h3>
          <p>Cuando registres una solicitud, aparecerá aquí.</p>
        </div>
      ) : (
        <div className="solicitudes-lista">
            <div className="seccion-solicitudes-titulo">
                <div>
                <h2>Solicitudes pendientes</h2>
                <p>Solicitudes que esperan una respuesta de almacén.</p>
                </div>
                <span>{solicitudesPendientes.length}</span>
            </div>

            {solicitudesPendientes.map((solicitud) => {
            const estado =
              estadoInfo[solicitud.estado] || estadoInfo.PENDIENTE;
            const IconoEstado = estado.icono;

            return (
              <article className="solicitud-card" key={solicitud.id}>
                <div className="solicitud-card-header">
                  <div>
                    <span className="solicitud-numero">
                      SOLICITUD N.° {solicitud.id}
                    </span>
                    <p className="solicitud-fecha">
                      <Clock size={14} />
                      {fecha(solicitud.createdAt)}
                    </p>
                  </div>

                  <span className={`solicitud-estado ${estado.clase}`}>
                    <IconoEstado size={15} />
                    {estado.texto}
                  </span>
                </div>

                {solicitud.observacion && (
                  <div className="solicitud-observacion">
                    <strong>Mi observación:</strong>
                    <p>{solicitud.observacion}</p>
                  </div>
                )}

                <div className="solicitud-productos">
                  <h3>
                    <Package size={17} />
                    Productos solicitados
                  </h3>

                  {solicitud.detalles?.map((detalle) => (
                    <div
                      className="solicitud-producto"
                      key={detalle.id}
                    >
                      <div className="solicitud-producto-info">
                        <strong>{detalle.producto?.nombre}</strong>
                        <span>
                          Código: {detalle.producto?.codigo}
                        </span>
                        <span>
                          Categoría:{" "}
                          {detalle.producto?.categoria?.nombre || "—"}
                        </span>
                      </div>

                      <div className="solicitud-cantidades">
                        <div>
                          <span>Solicitada</span>
                          <strong>{detalle.cantidadSolicitada}</strong>
                        </div>
                        <div>
                          <span>Aprobada</span>
                          <strong>
                            {detalle.cantidadAprobada ?? "—"}
                          </strong>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {solicitud.observacionAdmin && (
                  <div className="solicitud-respuesta-admin">
                    <strong>Respuesta de almacén:</strong>
                    <p>{solicitud.observacionAdmin}</p>
                  </div>
                )}

                {solicitud.administrador && (
                  <p className="solicitud-administrador">
                    Atendido por: {solicitud.administrador.nombre}
                  </p>
                )}

                {solicitud.estado === "RECHAZADA" && (
                  <button
                    className="btn-editar-solicitud"
                    onClick={() => abrirEditor(solicitud)}
                  >
                    <Pencil size={16} />
                    Editar solicitud
                  </button>
                )}

                {solicitud.estado === "ENTREGADA" && (
                  <div className="solicitud-entrega">
                    <CheckCircle size={17} />
                    Los productos aprobados fueron registrados como entregados.
                  </div>
                )}
              </article>
            );
          })}
          <div className="seccion-solicitudes-titulo historial-personal-titulo">
            <div>
                <h2>Mi historial de solicitudes</h2>
                <p>Consulta tus solicitudes aprobadas, rechazadas y entregadas.</p>
            </div>
            <span>{historialFiltrado.length}</span>
            </div>

            <div className="historial-personal-filtros">
            <div className="historial-personal-busqueda">
                <Search size={18} />
                <input
                type="text"
                placeholder="Buscar por número, producto o código..."
                value={busquedaHistorial}
                onChange={(e) => setBusquedaHistorial(e.target.value)}
                />
            </div>

            <select
                value={estadoHistorial}
                onChange={(e) => setEstadoHistorial(e.target.value)}
            >
                <option value="TODOS">Todos los estados</option>
                <option value="APROBADA">Aprobadas</option>
                <option value="RECHAZADA">Rechazadas</option>
                <option value="ENTREGADA">Entregadas</option>
            </select>

            <div className="historial-personal-fecha">
                <label>Desde</label>
                <input
                type="date"
                value={fechaDesde}
                max={fechaHasta || undefined}
                onChange={(e) => setFechaDesde(e.target.value)}
                />
            </div>

            <div className="historial-personal-fecha">
                <label>Hasta</label>
                <input
                type="date"
                value={fechaHasta}
                min={fechaDesde || undefined}
                onChange={(e) => setFechaHasta(e.target.value)}
                />
            </div>

            <button
                type="button"
                onClick={limpiarFiltrosHistorial}
                className="historial-personal-limpiar"
            >
                <X size={16} />
                Limpiar
            </button>
            </div>

            {historialFiltrado.length === 0 ? (
            <div className="historial-personal-vacio">
                <ClipboardList size={30} />
                <p>No se encontraron solicitudes en el historial.</p>
            </div>
            ) : (
            <div className="historial-personal-lista">
                {historialFiltrado.map((solicitud) => {
                const estado =
                    estadoInfo[solicitud.estado] || estadoInfo.PENDIENTE;
                const IconoEstado = estado.icono;

                return (
                    <article
                    className="historial-personal-card"
                    key={solicitud.id}
                    >
                    <div>
                        <strong>Solicitud N.° {solicitud.id}</strong>
                        <p>{fecha(solicitud.createdAt)}</p>
                        <span>
                        {solicitud.detalles?.length || 0} productos
                        </span>
                    </div>

                    <span className={`solicitud-estado ${estado.clase}`}>
                        <IconoEstado size={15} />
                        {estado.texto}
                    </span>

                    <button
                        type="button"
                        onClick={() => setSolicitudDetalle(solicitud)}
                    >
                        Ver detalles
                    </button>

                    {solicitud.estado === "RECHAZADA" && (
                        <button
                        type="button"
                        className="btn-editar-solicitud"
                        onClick={() => abrirEditor(solicitud)}
                        >
                        <Pencil size={16} />
                        Editar solicitud
                        </button>
                    )}
                    </article>
                );
                })}
            </div>
            )}
        </div>
      )}

      {solicitudEditando !== null && (
        <div className="editor-solicitud-overlay">
          <div className="editor-solicitud">
            <div className="editor-solicitud-header">
              <div>
                <span className="eyebrow">CORREGIR SOLICITUD</span>
                <h2>Solicitud N.° {solicitudEditando}</h2>
                <p>Modifica los productos y vuelve a enviarla.</p>
              </div>

              <button
                className="editor-cerrar"
                onClick={cerrarEditor}
                disabled={enviando}
                aria-label="Cerrar editor"
              >
                <X size={21} />
              </button>
            </div>

            {errorEditor && (
              <div className="alerta-solicitudes">
                <AlertCircle size={18} />
                {errorEditor}
              </div>
            )}

            <div className="editor-bloque">
              <h3>Agregar productos</h3>

              <div className="editor-tabs-inventario">
                <button
                  type="button"
                  className={
                    tipoInventarioEditor === "PAPELERIA" ? "activo" : ""
                  }
                  onClick={() => {
                    setTipoInventarioEditor("PAPELERIA");
                    setBusquedaProducto("");
                  }}
                  disabled={enviando}
                >
                  Papelería
                </button>

                <button
                  type="button"
                  className={
                    tipoInventarioEditor === "CONSUMIBLES" ? "activo" : ""
                  }
                  onClick={() => {
                    setTipoInventarioEditor("CONSUMIBLES");
                    setBusquedaProducto("");
                  }}
                  disabled={enviando}
                >
                  Consumibles
                </button>
              </div>

              <div className="editor-busqueda">
                <Search size={18} />
                <input
                  type="text"
                  placeholder={`Buscar en ${
                    tipoInventarioEditor === "PAPELERIA"
                      ? "Papelería"
                      : "Consumibles"
                  }...`}
                  value={busquedaProducto}
                  onChange={(e) => setBusquedaProducto(e.target.value)}
                />
              </div>

              {cargandoProductos ? (
                <p>Cargando productos...</p>
              ) : (
                <div className="editor-productos-disponibles">
                  {productosFiltrados.slice(0, 20).map((producto) => (
                    <div
                      className="editor-producto-disponible"
                      key={producto.id}
                    >
                      <div>
                        <strong>{producto.nombre}</strong>
                        <span>
                          {producto.codigo} · Stock: {producto.stockActual}
                        </span>
                      </div>

                      <button
                        onClick={() => agregarProducto(producto)}
                        disabled={enviando}
                        title="Agregar producto"
                      >
                        <Plus size={17} />
                      </button>
                    </div>
                  ))}

                  {productosFiltrados.length === 0 && (
                    <p>No se encontraron productos en esta categoría.</p>
                  )}
                </div>
              )}
            </div>

            <div className="editor-bloque">
              <h3>Productos de la solicitud</h3>

              {carrito.length === 0 ? (
                <p>No hay productos agregados.</p>
              ) : (
                <div className="editor-carrito">
                  {carrito.map((item) => (
                    <div
                      className="editor-carrito-item"
                      key={item.productoId}
                    >
                      <div className="editor-carrito-info">
                        <strong>{item.nombre}</strong>
                        <span>{item.codigo}</span>
                      </div>

                      <div className="editor-cantidad">
                        <button
                          onClick={() =>
                            cambiarCantidad(
                              item.productoId,
                              item.cantidad - 1
                            )
                          }
                          disabled={enviando || item.cantidad <= 1}
                        >
                          <Minus size={15} />
                        </button>

                        <strong>{item.cantidad}</strong>

                        <button
                          onClick={() =>
                            cambiarCantidad(
                              item.productoId,
                              item.cantidad + 1
                            )
                          }
                          disabled={enviando}
                        >
                          <Plus size={15} />
                        </button>
                      </div>

                      <button
                        className="editor-eliminar"
                        onClick={() => eliminarProducto(item.productoId)}
                        disabled={enviando}
                        title="Eliminar producto"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="editor-bloque">
              <h3>Observación</h3>

              <textarea
                value={observacionEditada}
                onChange={(e) => setObservacionEditada(e.target.value)}
                placeholder="Escribe una observación para el administrador..."
                rows={3}
                disabled={enviando}
              />
            </div>

            <div className="editor-acciones">
              <button
                className="editor-btn-cancelar"
                onClick={cerrarEditor}
                disabled={enviando}
              >
                Cancelar
              </button>

              <button
                className="editor-btn-enviar"
                onClick={reenviarSolicitud}
                disabled={enviando || cargandoProductos}
              >
                <Send size={16} />
                {enviando ? "Enviando..." : "Volver a enviar"}
              </button>
            </div>
          </div>
        </div>
      )}
      {solicitudDetalle && (
        <div className="editor-solicitud-overlay">
            <div className="detalle-historial-personal">
            <div className="editor-solicitud-header">
                <div>
                <span className="eyebrow">DETALLE DE SOLICITUD</span>
                <h2>Solicitud N.° {solicitudDetalle.id}</h2>
                <p>Registrada el {fecha(solicitudDetalle.createdAt)}</p>
                </div>

                <button
                className="editor-cerrar"
                onClick={() => setSolicitudDetalle(null)}
                aria-label="Cerrar detalles"
                >
                <X size={21} />
                </button>
            </div>

            <div className="detalle-historial-estado">
                <strong>Estado:</strong>
                <span
                className={`solicitud-estado ${
                    estadoInfo[solicitudDetalle.estado]?.clase || ""
                }`}
                >
                {estadoInfo[solicitudDetalle.estado]?.texto ||
                    solicitudDetalle.estado}
                </span>
            </div>

            <h3>Productos solicitados</h3>

            <div className="detalle-historial-tabla">
                <table>
                <thead>
                    <tr>
                    <th>Producto</th>
                    <th>Código</th>
                    <th>Tipo de inventario</th>
                    <th>Solicitada</th>
                    <th>Aprobada</th>
                    </tr>
                </thead>

                <tbody>
                    {solicitudDetalle.detalles?.map((detalle) => (
                    <tr key={detalle.id}>
                        <td>{detalle.producto?.nombre || "—"}</td>
                        <td>{detalle.producto?.codigo || "—"}</td>
                        <td>
                        {detalle.producto?.tipoInventario === "PAPELERIA"
                            ? "Papelería"
                            : "Consumibles"}
                        </td>
                        <td>{detalle.cantidadSolicitada}</td>
                        <td>{detalle.cantidadAprobada ?? "—"}</td>
                    </tr>
                    ))}
                </tbody>
                </table>
            </div>

            {solicitudDetalle.observacion && (
                <div className="solicitud-observacion">
                <strong>Mi observación:</strong>
                <p>{solicitudDetalle.observacion}</p>
                </div>
            )}

            {solicitudDetalle.observacionAdmin && (
                <div className="solicitud-respuesta-admin">
                <strong>Respuesta de almacén:</strong>
                <p>{solicitudDetalle.observacionAdmin}</p>
                </div>
            )}

            {solicitudDetalle.administrador && (
                <p className="solicitud-administrador">
                Atendido por: {solicitudDetalle.administrador.nombre}
                </p>
            )}

            <div className="editor-acciones">
                <button
                className="editor-btn-cancelar"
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

export default MisSolicitudes;
