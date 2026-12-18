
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
  Pencil,
  Trash2,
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
  const [movimientoEditando, setMovimientoEditando] = useState(null);
  const [formularioEdicion, setFormularioEdicion] = useState({
    cantidad: "",
    documento: "",
    observacion: "",
  });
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
// LISTA DE PRODUCTOS DEL MOVIMIENTO
const [carrito, setCarrito] = useState([]);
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
    setCarrito([]);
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
    setCarrito([]);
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
// AGREGAR PRODUCTO A LA LISTA

// AGREGAR PRODUCTO A LA LISTA
const agregarProducto = () => {
  if (!formulario.productoId) {
    alert("Selecciona un producto.");
    return;
  }

  const cantidad = Number(formulario.cantidad);

  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    alert("Ingresa una cantidad válida.");
    return;
  }

  const producto = productos.find(
    (p) => p.id === Number(formulario.productoId)
  );

  if (!producto) {
    alert("Producto no encontrado.");
    return;
  }

  // SUMAR LAS CANTIDADES DEL MISMO PRODUCTO
  const cantidadExistente = carrito
    .filter((item) => item.productoId === producto.id)
    .reduce((total, item) => total + Number(item.cantidad), 0);

  const cantidadTotal = cantidadExistente + cantidad;

  // VALIDAR STOCK TOTAL
  if (
    formulario.tipo === "SALIDA" &&
    cantidadTotal > Number(producto.stockActual)
  ) {
    alert(
      `No puedes retirar ${cantidadTotal} unidades de ${producto.nombre}. Solo hay ${producto.stockActual} disponibles.`
    );
    return;
  }

  // AGREGAR UNA FILA INDEPENDIENTE
  setCarrito((actual) => [
    ...actual,
    {
      lineaId: `${producto.id}-${Date.now()}-${Math.random()}`,
      productoId: producto.id,
      codigo: producto.codigo,
      nombre: producto.nombre,
      unidad: producto.unidad,
      stockActual: producto.stockActual,
      cantidad,
      personalId: "",
    },
  ]);

  setFormulario((actual) => ({
    ...actual,
    productoId: "",
    cantidad: "",
  }));
};


// ELIMINAR UNA FILA DEL CARRITO
const eliminarProducto = (lineaId) => {
  setCarrito((actual) =>
    actual.filter((item) => item.lineaId !== lineaId)
  );
};

// CAMBIAR CANTIDAD DE UNA FILA
const cambiarCantidadProducto = (lineaId, cantidad) => {
  const nuevaCantidad = Number(cantidad);

  if (!Number.isInteger(nuevaCantidad) || nuevaCantidad <= 0) {
    return;
  }

  const itemActual = carrito.find(
    (item) => item.lineaId === lineaId
  );

  if (!itemActual) return;

  const producto = productos.find(
    (p) => p.id === itemActual.productoId
  );

  // SUMAR LAS DEMÁS FILAS DEL MISMO PRODUCTO
  const otrasCantidades = carrito
    .filter(
      (item) =>
        item.productoId === itemActual.productoId &&
        item.lineaId !== lineaId
    )
    .reduce((total, item) => total + Number(item.cantidad), 0);

  const cantidadTotal = otrasCantidades + nuevaCantidad;

  // VALIDAR STOCK TOTAL
  if (
    formulario.tipo === "SALIDA" &&
    producto &&
    cantidadTotal > Number(producto.stockActual)
  ) {
    alert(
      `Stock insuficiente para ${producto.nombre}. Disponible: ${producto.stockActual}. Ya tienes ${otrasCantidades} unidades asignadas en otras filas.`
    );
    return;
  }

  setCarrito((actual) =>
    actual.map((item) =>
      item.lineaId === lineaId
        ? { ...item, cantidad: nuevaCantidad }
        : item
    )
  );
};

// REGISTRAR MOVIMIENTO

const registrarMovimiento = async (e) => {
    e.preventDefault();

    if (carrito.length === 0) {
      alert("Agrega al menos un producto a la lista.");
      return;
    }

    // VALIDAR QUE CADA FILA TENGA DESTINATARIO
    if (formulario.tipo === "SALIDA") {
      const filaSinPersonal = carrito.find(
        (item) => !item.personalId
      );

      if (filaSinPersonal) {
        alert(
          `Selecciona quién recibirá el producto: ${filaSinPersonal.nombre}.`
        );
        return;
      }
    }

    // VALIDAR STOCK TOTAL POR PRODUCTO
    if (formulario.tipo === "SALIDA") {
      const cantidadesPorProducto = {};

      carrito.forEach((item) => {
        cantidadesPorProducto[item.productoId] =
          (cantidadesPorProducto[item.productoId] || 0) +
          Number(item.cantidad);
      });

      for (const [productoId, cantidadTotal] of Object.entries(
        cantidadesPorProducto
      )) {
        const producto = productos.find(
          (p) => p.id === Number(productoId)
        );

        if (
          !producto ||
          cantidadTotal > Number(producto.stockActual)
        ) {
          alert(
            `Stock insuficiente para ${producto?.nombre || "el producto"}. Disponible: ${producto?.stockActual ?? 0}. Solicitado: ${cantidadTotal}.`
          );
          return;
        }
      }
    }

    // DETALLE PARA CONFIRMAR
    const detalleProductos = carrito
      .map((item) => {
        const persona = personal.find(
          (p) => p.id === Number(item.personalId)
        );

        return formulario.tipo === "SALIDA"
          ? `${item.nombre}: ${item.cantidad} ${item.unidad} → ${persona?.nombreCompleto || "Sin asignar"}`
          : `${item.nombre}: ${item.cantidad} ${item.unidad}`;
      })
      .join("\n");

    const mensaje =
      formulario.tipo === "SALIDA"
        ? `¿Confirmas registrar estas entregas?\n\n${detalleProductos}`
        : `¿Confirmas registrar la siguiente entrada?\n\n${detalleProductos}`;

    if (!window.confirm(mensaje)) return;

    try {
      setGuardando(true);

      await api.post("/movimientos", {
        tipo: formulario.tipo,

        items: carrito.map((item) => ({
          productoId: item.productoId,
          cantidad: Number(item.cantidad),
          personalId:
            formulario.tipo === "SALIDA"
              ? Number(item.personalId)
              : null,
        })),

        documento:
          formulario.tipo === "ENTRADA"
            ? formulario.documento
            : null,

        observacion: formulario.observacion,
      });

      alert(
        formulario.tipo === "ENTRADA"
          ? "Entradas registradas correctamente."
          : "Entregas registradas correctamente."
      );

      setFormulario({
        tipo: "ENTRADA",
        productoId: "",
        cantidad: "",
        personalId: "",
        documento: "",
        observacion: "",
      });

      setCarrito([]);

      await cargarDatos();
    } catch (error) {
      console.error("Error al registrar movimiento:", error);

      alert(
        error.response?.data?.mensaje ||
        "No se pudieron registrar los movimientos."
      );
    } finally {
      setGuardando(false);
    }
  };
// ABRIR EDICIÓN DE MOVIMIENTO
const abrirEdicion = (movimiento) => {
  if (movimiento.detalleSolicitudId) {
    alert("Este movimiento pertenece a una solicitud y no se puede editar aquí.");
    return;
  }
  setMovimientoEditando(movimiento);
  setFormularioEdicion({
    cantidad: String(movimiento.cantidad),
    documento: movimiento.documento || "",
    observacion: movimiento.observacion || "",
    personalId: movimiento.personalId
      ? String(movimiento.personalId)
      : "",
  });
};

// GUARDAR EDICIÓN
const guardarEdicion = async (e) => {
  e.preventDefault();

  const cantidad = Number(formularioEdicion.cantidad);

  if (
    !Number.isInteger(cantidad) ||
    (movimientoEditando.tipo === "AJUSTE" ? cantidad < 0 : cantidad <= 0)
  ) {
    alert("Ingresa una cantidad válida.");
    return;
  }
  // VALIDAR PERSONA EN SALIDAS
  if (
    movimientoEditando.tipo === "SALIDA" &&
    !formularioEdicion.personalId
  ) {
    alert("Selecciona la persona que recibió el producto.");
    return;
  }
  if (!window.confirm("¿Confirmas actualizar este movimiento y el stock del producto?")) {
    return;
  }

  try {
    setGuardando(true);

    await api.put(`/movimientos/${movimientoEditando.id}`, {
      cantidad,
      documento:
        movimientoEditando.tipo === "ENTRADA"
          ? formularioEdicion.documento
          : null,
      observacion: formularioEdicion.observacion,
      personalId:
        movimientoEditando.tipo === "SALIDA"
          ? Number(formularioEdicion.personalId)
          : null,
    });

    alert("Movimiento actualizado y stock corregido correctamente.");

    setMovimientoEditando(null);

    await cargarDatos();
  } catch (error) {
    console.error("Error al editar movimiento:", error);

    alert(
      error.response?.data?.mensaje ||
      "No se pudo actualizar el movimiento."
    );
  } finally {
    setGuardando(false);
  }
};

// ELIMINAR MOVIMIENTO
const eliminarMovimiento = async (movimiento) => {
  if (movimiento.detalleSolicitudId) {
    alert("Este movimiento pertenece a una solicitud y no se puede eliminar aquí.");
    return;
  }

  const confirmar = window.confirm(
    `¿Estás seguro de eliminar el movimiento de ${movimiento.producto?.nombre}?\n\n` +
    `Cantidad: ${movimiento.cantidad}\n\n` +
    "También se actualizará el stock del producto."
  );

  if (!confirmar) return;

  try {
    setGuardando(true);

    await api.delete(`/movimientos/${movimiento.id}`);

    alert("Movimiento eliminado y stock actualizado correctamente.");

    await cargarDatos();
  } catch (error) {
    console.error("Error al eliminar movimiento:", error);

    alert(
      error.response?.data?.mensaje ||
      "No se pudo eliminar el movimiento."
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

            {/* CANTIDAD Y AGREGAR */}
            <div className="mov-campo">
              <label>Cantidad</label>

              <div className="mov-cantidad-agregar">
                <input
                  type="number"
                  name="cantidad"
                  min="1"
                  max={
                    formulario.tipo === "SALIDA"
                      ? productoSeleccionado?.stockActual ?? 0
                      : undefined
                  }
                  step="1"
                  value={formulario.cantidad}
                  onChange={cambiarCampo}
                  placeholder="Ingresar cantidad"
                />

                <button
                  type="button"
                  onClick={agregarProducto}
                  disabled={!formulario.productoId || !formulario.cantidad}
                >
                  Agregar
                </button>
              </div>
            </div>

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

          {/* LISTA DE PRODUCTOS AGREGADOS */}
          {carrito.length > 0 && (
            <div className="mov-carrito">
              <h4>Productos agregados ({carrito.length})</h4>

              <div className="mov-carrito-tabla-contenedor">
                <table className="mov-carrito-tabla">
                  <thead>
                  <tr>
                    <th>Código</th>
                    <th>Producto</th>
                    <th>Stock disponible</th>
                    <th>Cantidad</th>
                    <th>Unidad</th>
                    {formulario.tipo === "SALIDA" && (
                      <th>Persona que recibe</th>
                    )}
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {carrito.map((item) => (
                    <tr key={item.lineaId}>
                      <td>{item.codigo}</td>

                      <td>{item.nombre}</td>

                      <td>{item.stockActual}</td>

                      <td>
                        <input
                          type="number"
                          min="1"
                          max={
                            formulario.tipo === "SALIDA"
                              ? item.stockActual
                              : undefined
                          }
                          step="1"
                          value={item.cantidad}
                          onChange={(e) =>
                            cambiarCantidadProducto(
                              item.lineaId,
                              e.target.value
                            )
                          }
                        />
                      </td>

                      <td>{item.unidad}</td>

                      {formulario.tipo === "SALIDA" && (
                        <td>
                          <select
                            className="mov-select-personal"
                            value={item.personalId}
                            required
                            onChange={(e) =>
                              setCarrito((actual) =>
                                actual.map((fila) =>
                                  fila.lineaId === item.lineaId
                                    ? {
                                        ...fila,
                                        personalId: e.target.value,
                                      }
                                    : fila
                                )
                              )
                            }
                          >
                            <option value="">Seleccionar personal</option>

                            {personal
                              .filter((persona) => persona.activo !== false)
                              .map((persona) => (
                                <option key={persona.id} value={persona.id}>
                                  {persona.nombreCompleto}
                                </option>
                              ))}
                          </select>
                        </td>
                      )}

                      <td>
                        <button
                          type="button"
                          onClick={() => eliminarProducto(item.lineaId)}
                          title="Eliminar producto"
                        >
                          <X size={17} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                </table>
              </div>
            </div>
          )}

          {formulario.tipo === "SALIDA" && (
           <p className="mov-aviso">
              Asigna una persona a cada producto antes de registrar la salida.
            </p>
          )}

         <button
            type="submit"
            className="mov-btn-guardar"
            disabled={guardando || carrito.length === 0}
          >
            {guardando
              ? "Registrando..."
              : formulario.tipo === "ENTRADA"
                ? "Registrar entrada"
                : "Registrar entrega"}
          </button>
        </form>
      </div>
      {/* MODAL DE EDICIÓN DE MOVIMIENTO */}
      {movimientoEditando && (
        <div className="mov-modal-fondo">
          <div className="mov-modal-productos mov-modal-edicion">
            <div className="mov-modal-header">
              <div>
                <h3>Editar movimiento</h3>
                <p>
                  {movimientoEditando.producto?.nombre}
                </p>
              </div>

              <button
                type="button"
                className="mov-modal-cerrar"
                onClick={() => setMovimientoEditando(null)}
                aria-label="Cerrar"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={guardarEdicion} className="mov-edicion-form">
              <div className="mov-campo">
                <label>Tipo de movimiento</label>
                <input
                  type="text"
                  value={movimientoEditando.tipo}
                  disabled
                />
              </div>

              <div className="mov-campo">
                <label>Producto</label>
                <input
                  type="text"
                  value={movimientoEditando.producto?.nombre || ""}
                  disabled
                />
              </div>

              <div className="mov-campo">
                <label>Cantidad</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={formularioEdicion.cantidad}
                  onChange={(e) =>
                    setFormularioEdicion((actual) => ({
                      ...actual,
                      cantidad: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              {/* CAMPOS EXCLUSIVOS DE ENTRADA */}
              {movimientoEditando.tipo === "ENTRADA" && (
                <div className="mov-campo">
                  <label>N.º de documento</label>
                  <input
                    type="text"
                    value={formularioEdicion.documento}
                    onChange={(e) =>
                      setFormularioEdicion((actual) => ({
                        ...actual,
                        documento: e.target.value,
                      }))
                    }
                    placeholder="Factura, guía, etc."
                  />
                </div>
              )}

              {/* CAMPO EXCLUSIVO DE SALIDA */}
              {movimientoEditando.tipo === "SALIDA" && (
                <div className="mov-campo">
                  <label>Persona que recibe</label>
                  <select
                    className="mov-select-personal"
                    value={formularioEdicion.personalId || ""}
                    onChange={(e) =>
                      setFormularioEdicion((actual) => ({
                        ...actual,
                        personalId: e.target.value,
                      }))
                    }
                    required
                  >
                    <option value="">Seleccionar personal</option>

                    {personal
                      .filter(
                        (persona) =>
                          persona.activo !== false ||
                          persona.id === Number(formularioEdicion.personalId)
                      )
                      .map((persona) => (
                        <option key={persona.id} value={persona.id}>
                          {persona.nombreCompleto}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div className="mov-campo">
                <label>Observación</label>
                <textarea
                  value={formularioEdicion.observacion}
                  onChange={(e) =>
                    setFormularioEdicion((actual) => ({
                      ...actual,
                      observacion: e.target.value,
                    }))
                  }
                  placeholder="Detalle del movimiento"
                  rows="3"
                />
              </div>

              <div className="mov-edicion-acciones">
                <button
                  type="button"
                  onClick={() => setMovimientoEditando(null)}
                  disabled={guardando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={guardando}
                >
                  {guardando ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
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
              placeholder="Buscar producto, persona o documento..."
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
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="10" className="mov-vacio">
                    Cargando movimientos...
                  </td>
                </tr>
              ) : movimientosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan="10" className="mov-vacio">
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
                    <td>
                      <div className="mov-acciones">
                        <button
                          type="button"
                          className="mov-btn-editar"
                          title="Editar movimiento"
                          disabled={guardando || Boolean(movimiento.detalleSolicitudId)}
                          onClick={() => abrirEdicion(movimiento)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          className="mov-btn-eliminar"
                          title="Eliminar movimiento"
                          disabled={guardando || Boolean(movimiento.detalleSolicitudId)}
                          onClick={() => eliminarMovimiento(movimiento)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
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
