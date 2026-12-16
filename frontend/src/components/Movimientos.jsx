
import { useEffect, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  RefreshCw,
  Search,
  ClipboardList,
  FileText,
  Package,
  ChevronRight,
  X,
} from "lucide-react";

import api from "../services/api";
import "./Movimientos.css";

const fechaFormato = (fecha) => {
  return new Date(fecha).toLocaleString("es-PE");
};

export default function Movimientos() {
  const [tipoInventario, setTipoInventario] = useState("PAPELERIA");

  const [productos, setProductos] = useState([]);
  const [personal, setPersonal] = useState([]);
  const [movimientos, setMovimientos] = useState([]);

  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const [busqueda, setBusqueda] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("TODOS");
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");

  // Modal de selección de productos
  const [modalProductos, setModalProductos] = useState(false);
  const [busquedaProducto, setBusquedaProducto] = useState("");

  const [formulario, setFormulario] = useState({
    tipo: "ENTRADA",
    productoId: "",
    cantidad: "",
    personalId: "",
    documento: "",
    observacion: "",
  });

  // CARGAR DATOS
  const cargarDatos = async () => {
    try {
      setCargando(true);

      const [
        respuestaProductos,
        respuestaMovimientos,
        respuestaPersonal,
      ] = await Promise.all([
        api.get("/productos", {
          params: { tipoInventario },
        }),
        api.get("/movimientos", {
          params: { tipoInventario },
        }),
        api.get("/personal"),
      ]);

      setProductos(respuestaProductos.data);
      setMovimientos(respuestaMovimientos.data);
      setPersonal(respuestaPersonal.data);
    } catch (error) {
      console.error("Error al cargar movimientos:", error);
      alert(
        "No se pudieron cargar los datos. Verifica las rutas del backend."
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, [tipoInventario]);

  // CAMBIAR INVENTARIO
  const cambiarInventario = (tipo) => {
    setTipoInventario(tipo);
    setBusqueda("");
    setBusquedaProducto("");
    setModalProductos(false);

    setFormulario({
      tipo: "ENTRADA",
      productoId: "",
      cantidad: "",
      personalId: "",
      documento: "",
      observacion: "",
    });
  };

  // CAMBIAR CAMPOS
  const cambiarCampo = (e) => {
    setFormulario((actual) => ({
      ...actual,
      [e.target.name]: e.target.value,
    }));
  };

  // CAMBIAR TIPO DE MOVIMIENTO
  const cambiarTipo = (tipo) => {
    setFormulario({
      tipo,
      productoId: "",
      cantidad: "",
      personalId: "",
      documento: "",
      observacion: "",
    });
  };

  // PRODUCTO SELECCIONADO
  const productoSeleccionado = productos.find(
    (producto) => producto.id === Number(formulario.productoId)
  );

  // FILTRAR PRODUCTOS DEL MODAL
  const productosFiltrados = productos.filter((producto) => {
    const texto = busquedaProducto.trim().toLowerCase();

    if (!texto) return true;

    return (
      producto.nombre?.toLowerCase().includes(texto) ||
      producto.codigo?.toLowerCase().includes(texto)
    );
  });

  // SELECCIONAR PRODUCTO
  const seleccionarProducto = (producto) => {
    setFormulario((actual) => ({
      ...actual,
      productoId: String(producto.id),
    }));

    setModalProductos(false);
    setBusquedaProducto("");
  };

  // ABRIR MODAL
  const abrirModalProductos = () => {
    setBusquedaProducto("");
    setModalProductos(true);
  };

  // REGISTRAR MOVIMIENTO
  const registrarMovimiento = async (e) => {
    e.preventDefault();

    if (!formulario.productoId || !formulario.cantidad) {
      alert("Selecciona un producto e ingresa una cantidad.");
      return;
    }

    if (formulario.tipo === "SALIDA" && !formulario.personalId) {
      alert("Selecciona la persona que recibirá el producto.");
      return;
    }

    const cantidad = Number(formulario.cantidad);

    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      alert("La cantidad debe ser un número entero mayor que cero.");
      return;
    }

    const producto = productos.find(
      (p) => p.id === Number(formulario.productoId)
    );

    if (!producto) {
      alert("El producto seleccionado no existe.");
      return;
    }

    if (
      formulario.tipo === "SALIDA" &&
      cantidad > producto.stockActual
    ) {
      alert("No hay stock suficiente para realizar esta salida.");
      return;
    }

    const persona = personal.find(
      (p) => p.id === Number(formulario.personalId)
    );

    const mensaje =
      formulario.tipo === "SALIDA"
        ? `¿Confirmas entregar ${cantidad} unidades de "${producto.nombre}" a ${persona?.nombreCompleto}?`
        : `¿Confirmas ingresar ${cantidad} unidades de "${producto.nombre}" al inventario?`;

    if (!window.confirm(mensaje)) return;

    try {
      setGuardando(true);

      await api.post("/movimientos", {
        tipo: formulario.tipo,
        productoId: Number(formulario.productoId),
        cantidad,
        personalId:
          formulario.tipo === "SALIDA"
            ? Number(formulario.personalId)
            : null,
        documento:
          formulario.tipo === "ENTRADA"
            ? formulario.documento
            : null,
        observacion: formulario.observacion,
        usuarioId: 1,
      });

      alert(
        formulario.tipo === "ENTRADA"
          ? "Entrada registrada correctamente."
          : "Salida registrada correctamente."
      );

      setFormulario({
        tipo: "ENTRADA",
        productoId: "",
        cantidad: "",
        personalId: "",
        documento: "",
        observacion: "",
      });

      await cargarDatos();
    } catch (error) {
      console.error("Error al registrar movimiento:", error);

      alert(
        error.response?.data?.mensaje ||
          "No se pudo registrar el movimiento."
      );
    } finally {
      setGuardando(false);
    }
  };

  // FILTRAR HISTORIAL
  const movimientosFiltrados = movimientos.filter((movimiento) => {
    const texto = busqueda.toLowerCase();

    const coincideTipo =
      filtroTipo === "TODOS" || movimiento.tipo === filtroTipo;

    const coincideBusqueda =
      movimiento.producto?.nombre?.toLowerCase().includes(texto) ||
      movimiento.producto?.codigo?.toLowerCase().includes(texto) ||
      movimiento.tipo?.toLowerCase().includes(texto) ||
      movimiento.documento?.toLowerCase().includes(texto) ||
      movimiento.personal?.nombreCompleto?.toLowerCase().includes(texto);

    const fechaMovimiento = new Date(movimiento.createdAt);

    const fechaMovimientoDia = new Date(
      fechaMovimiento.getFullYear(),
      fechaMovimiento.getMonth(),
      fechaMovimiento.getDate()
    );

    const desde = fechaDesde
      ? new Date(`${fechaDesde}T00:00:00`)
      : null;

    const hasta = fechaHasta
      ? new Date(`${fechaHasta}T23:59:59.999`)
      : null;

    const coincideDesde = !desde || fechaMovimientoDia >= desde;
    const coincideHasta = !hasta || fechaMovimiento <= hasta;

    return (
      coincideTipo &&
      coincideBusqueda &&
      coincideDesde &&
      coincideHasta
    );
  });

  return (
    <div className="movimientos-container">

      {/* ENCABEZADO */}
      <div className="movimientos-header">
        <div>
          <h2>Movimientos de inventario</h2>
          <p>Control de ingresos y entregas de materiales.</p>
        </div>

        <button
          type="button"
          className="mov-btn-actualizar"
          onClick={cargarDatos}
          disabled={cargando}
        >
          <RefreshCw size={16} />
          Actualizar
        </button>
      </div>

      {/* SELECCIÓN DE INVENTARIO */}
      <div className="mov-inventarios">
        <button
          type="button"
          className={
            tipoInventario === "PAPELERIA"
              ? "mov-inventario activo"
              : "mov-inventario"
          }
          onClick={() => cambiarInventario("PAPELERIA")}
        >
          <FileText size={20} />
          <span>
            <strong>PAPELERÍA</strong>
            <small>Útiles y materiales de oficina</small>
          </span>
        </button>

        <button
          type="button"
          className={
            tipoInventario === "CONSUMIBLES"
              ? "mov-inventario activo"
              : "mov-inventario"
          }
          onClick={() => cambiarInventario("CONSUMIBLES")}
        >
          <Package size={20} />
          <span>
            <strong>CONSUMIBLES</strong>
            <small>Tintas, tóner y materiales de consumo</small>
          </span>
        </button>
      </div>

      {/* FORMULARIO */}
      <div className="movimiento-form-card">
        <h3>
          <ClipboardList size={19} />
          Registrar movimiento -{" "}
          {tipoInventario === "PAPELERIA"
            ? "Papelería"
            : "Consumibles"}
        </h3>

        <form onSubmit={registrarMovimiento}>

          {/* TIPO DE MOVIMIENTO */}
          <div className="movimiento-tipos">
            <button
              type="button"
              className={
                formulario.tipo === "ENTRADA"
                  ? "activo entrada"
                  : ""
              }
              onClick={() => cambiarTipo("ENTRADA")}
            >
              <ArrowDownToLine size={18} />
              Entrada
            </button>

            <button
              type="button"
              className={
                formulario.tipo === "SALIDA"
                  ? "activo salida"
                  : ""
              }
              onClick={() => cambiarTipo("SALIDA")}
            >
              <ArrowUpFromLine size={18} />
              Salida
            </button>
          </div>

          <div className="movimiento-form-grid">

            {/* SELECCIONAR PRODUCTO */}
            <div className="mov-campo mov-campo-producto">
              <label>Producto</label>

              <button
                type="button"
                className="mov-producto-selector"
                onClick={abrirModalProductos}
              >
                <span>
                  {productoSeleccionado
                    ? `${productoSeleccionado.codigo} - ${productoSeleccionado.nombre}`
                    : "Seleccionar producto"}
                </span>

                <Search size={18} />
              </button>

              {productoSeleccionado && (
                <small className="mov-producto-info">
                  Stock disponible: {productoSeleccionado.stockActual}
                </small>
              )}
            </div>

            {/* CANTIDAD */}
            <div className="mov-campo">
              <label>Cantidad</label>

              <input
                type="number"
                name="cantidad"
                min="1"
                step="1"
                value={formulario.cantidad}
                onChange={cambiarCampo}
                placeholder="Ingresar cantidad"
                required
              />
            </div>

            {/* PERSONAL */}
            {formulario.tipo === "SALIDA" && (
              <div className="mov-campo">
                <label>Persona que recibe</label>

                <select
                  name="personalId"
                  value={formulario.personalId}
                  onChange={cambiarCampo}
                  required
                >
                  <option value="">Seleccionar personal</option>

                  {personal
                    .filter((persona) => persona.activo !== false)
                    .map((persona) => (
                      <option key={persona.id} value={persona.id}>
                        {persona.codigo} - {persona.nombreCompleto}
                      </option>
                    ))}
                </select>
              </div>
            )}

            {/* DOCUMENTO */}
            {formulario.tipo === "ENTRADA" && (
              <div className="mov-campo">
                <label>N.º de documento</label>

                <input
                  type="text"
                  name="documento"
                  value={formulario.documento}
                  onChange={cambiarCampo}
                  placeholder="Factura, guía, etc."
                />
              </div>
            )}

            {/* OBSERVACIÓN */}
            <div className="mov-campo">
              <label>Observación</label>

              <input
                type="text"
                name="observacion"
                value={formulario.observacion}
                onChange={cambiarCampo}
                placeholder="Detalle del movimiento"
              />
            </div>
          </div>

          {formulario.tipo === "SALIDA" && (
            <p className="mov-aviso">
              La entrega quedará registrada a nombre de la persona seleccionada.
            </p>
          )}

          <button
            type="submit"
            className="mov-btn-guardar"
            disabled={guardando}
          >
            {guardando
              ? "Registrando..."
              : formulario.tipo === "ENTRADA"
                ? "Registrar entrada"
                : "Registrar entrega"}
          </button>
        </form>
      </div>

      {/* MODAL DE SELECCIÓN DE PRODUCTOS */}
      {modalProductos && (
        <div
          className="mov-modal-fondo"
          onClick={() => setModalProductos(false)}
        >
          <div
            className="mov-modal-productos"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mov-modal-header">
              <div>
                <h3>Seleccionar producto</h3>
                <p>
                  {tipoInventario === "PAPELERIA"
                    ? "Inventario de Papelería"
                    : "Inventario de Consumibles"}
                </p>
              </div>

              <button
                type="button"
                className="mov-modal-cerrar"
                onClick={() => setModalProductos(false)}
                aria-label="Cerrar"
              >
                <X size={21} />
              </button>
            </div>

            {/* BUSCADOR DEL MODAL */}
            <div className="mov-modal-buscador">
              <Search size={19} />

              <input
                type="text"
                placeholder="Buscar por nombre o código..."
                value={busquedaProducto}
                onChange={(e) => setBusquedaProducto(e.target.value)}
                autoFocus
              />

              {busquedaProducto && (
                <button
                  type="button"
                  onClick={() => setBusquedaProducto("")}
                >
                  Limpiar
                </button>
              )}
            </div>

            {/* LISTA DE PRODUCTOS */}
            <div className="mov-modal-lista">
              {productosFiltrados.length === 0 ? (
                <div className="mov-modal-vacio">
                  <Package size={32} />
                  <strong>No se encontraron productos</strong>
                  <span>Prueba con otro nombre o código.</span>
                </div>
              ) : (
                productosFiltrados.map((producto) => (
                  <button
                    type="button"
                    key={producto.id}
                    className={`mov-modal-producto ${
                      formulario.productoId === String(producto.id)
                        ? "seleccionado"
                        : ""
                    }`}
                    onClick={() => seleccionarProducto(producto)}
                  >
                    <div className="mov-modal-producto-icono">
                      <Package size={19} />
                    </div>

                    <div className="mov-modal-producto-datos">
                      <strong>{producto.nombre}</strong>
                      <small>{producto.codigo}</small>
                    </div>

                    <span className="mov-modal-stock">
                      Stock: {producto.stockActual}
                    </span>

                    <ChevronRight size={18} />
                  </button>
                ))
              )}
            </div>

            <div className="mov-modal-footer">
              {productosFiltrados.length} productos encontrados
            </div>
          </div>
        </div>
      )}

      {/* HISTORIAL */}
      <div className="movimiento-historial">
        <div className="movimiento-historial-header">
          <div>
            <h3>Historial de movimientos</h3>
            <p>
              Historial de{" "}
              {tipoInventario === "PAPELERIA"
                ? "Papelería"
                : "Consumibles"}.
            </p>
          </div>

          <div className="mov-filtros">
            <button
              type="button"
              className={filtroTipo === "TODOS" ? "activo" : ""}
              onClick={() => setFiltroTipo("TODOS")}
            >
              Todos
            </button>

            <button
              type="button"
              className={
                filtroTipo === "ENTRADA"
                  ? "activo entrada"
                  : ""
              }
              onClick={() => setFiltroTipo("ENTRADA")}
            >
              Entradas
            </button>

            <button
              type="button"
              className={
                filtroTipo === "SALIDA"
                  ? "activo salida"
                  : ""
              }
              onClick={() => setFiltroTipo("SALIDA")}
            >
              Salidas
            </button>
          </div>

          <div className="mov-filtro-fechas">
            <div>
              <label>Desde</label>
              <input
                type="date"
                value={fechaDesde}
                onChange={(e) => setFechaDesde(e.target.value)}
              />
            </div>

            <div>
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
              onClick={() => {
                setFechaDesde("");
                setFechaHasta("");
              }}
            >
              Limpiar fechas
            </button>
          </div>

          <div className="mov-busqueda">
            <Search size={17} />

            <input
              type="text"
              placeholder="Buscar producto o persona..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
        </div>

        <div className="mov-tabla-contenedor">
          <table className="mov-tabla">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Tipo</th>
                <th>Producto</th>
                <th>Cantidad</th>
                <th>Stock anterior</th>
                <th>Stock nuevo</th>
                <th>Persona que recibe</th>
                <th>Documento</th>
                <th>Registrado por</th>
              </tr>
            </thead>

            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="9" className="mov-vacio">
                    Cargando movimientos...
                  </td>
                </tr>
              ) : movimientosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan="9" className="mov-vacio">
                    No hay movimientos registrados en este inventario.
                  </td>
                </tr>
              ) : (
                movimientosFiltrados.map((movimiento) => (
                  <tr key={movimiento.id}>
                    <td>{fechaFormato(movimiento.createdAt)}</td>

                    <td>
                      <span
                        className={`mov-badge mov-${movimiento.tipo.toLowerCase()}`}
                      >
                        {movimiento.tipo}
                      </span>
                    </td>

                    <td>
                      <strong>{movimiento.producto?.nombre}</strong>
                      <small>{movimiento.producto?.codigo}</small>
                    </td>

                    <td>{movimiento.cantidad}</td>
                    <td>{movimiento.stockAnterior}</td>
                    <td>{movimiento.stockNuevo}</td>

                    <td>
                      {movimiento.personal?.nombreCompleto || "—"}
                    </td>

                    <td>{movimiento.documento || "—"}</td>

                    <td>{movimiento.usuario?.nombre || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
