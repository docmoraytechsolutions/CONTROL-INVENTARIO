
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Package,
  X,
  Pencil,
  Trash2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from "lucide-react";

import api from "../services/api";
import "./Productos.css";

const formularioInicial = {
  codigo: "",
  nombre: "",
  descripcion: "",
  unidad: "UNIDAD",
  stockActual: 0,
  stockMinimo: 0,
  tipoInventario: "PAPELERIA",
  categoriaId: "",
};

function Productos({ inventario = "PAPELERÍA" }) {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [buscar, setBuscar] = useState("");
  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [formulario, setFormulario] = useState(formularioInicial);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  // ORDENAMIENTO
  const [campoOrden, setCampoOrden] = useState("nombre");
  const [direccionOrden, setDireccionOrden] = useState("asc");

  // PAGINACIÓN
  const [porPagina, setPorPagina] = useState(10);
  const [paginaActual, setPaginaActual] = useState(1);

  const tipoInventarioAPI = inventario
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();

  // CARGAR PRODUCTOS Y CATEGORÍAS
  const cargarDatos = async () => {
    try {
      setCargando(true);
      setError("");

      const [respuestaProductos, respuestaCategorias] = await Promise.all([
        api.get("/productos", {
          params: { tipoInventario: tipoInventarioAPI },
        }),
        api.get("/categorias", {
          params: { tipoInventario: tipoInventarioAPI },
        }),
      ]);

      setProductos(respuestaProductos.data);
      setCategorias(respuestaCategorias.data);
    } catch (err) {
      console.error(err);
      setError("No se pudieron cargar los productos. Verifica el servidor.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, [tipoInventarioAPI]);

  // REINICIAR PÁGINA CUANDO CAMBIAN LOS FILTROS
  useEffect(() => {
    setPaginaActual(1);
  }, [buscar, porPagina, campoOrden, direccionOrden, inventario]);

  // CAMBIAR CAMPOS DEL FORMULARIO
  const cambiarCampo = (e) => {
    const { name, value } = e.target;

    setFormulario((actual) => ({
      ...actual,
      [name]: value,
    }));
  };

  // ABRIR NUEVO PRODUCTO
  const abrirNuevo = async () => {
    try {
      setCargando(true);
      setError("");

      const respuesta = await api.get("/productos/siguiente-codigo", {
        params: { tipoInventario: tipoInventarioAPI },
      });

      setEditando(null);

      setFormulario({
        ...formularioInicial,
        codigo: respuesta.data.codigo,
        tipoInventario: tipoInventarioAPI,
        categoriaId: categorias[0]?.id?.toString() || "",
      });

      setModal(true);
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.mensaje ||
        "No se pudo generar el código del producto."
      );
    } finally {
      setCargando(false);
    }
  };

  // GUARDAR PRODUCTO
  const guardarProducto = async (e) => {
    e.preventDefault();

    try {
      setGuardando(true);
      setError("");

      const datos = {
        ...formulario,
        categoriaId: Number(formulario.categoriaId),
        stockMinimo: Number(formulario.stockMinimo),
        stockActual: Number(formulario.stockActual),
      };

      if (editando) {
        await api.put(`/productos/${editando}`, datos);
      } else {
        await api.post("/productos", datos);
      }

      setModal(false);
      setFormulario(formularioInicial);
      setEditando(null);

      await cargarDatos();
    } catch (err) {
      console.error("Error al guardar producto:", err.response?.data || err);

      setError(
        err.response?.data?.mensaje || "No se pudo guardar el producto."
      );
    } finally {
      setGuardando(false);
    }
  };

  // EDITAR PRODUCTO
  const editarProducto = (producto) => {
    setEditando(producto.id);

    setFormulario({
      codigo: producto.codigo,
      nombre: producto.nombre,
      descripcion: producto.descripcion || "",
      unidad: producto.unidad,
      stockMinimo: producto.stockMinimo,
      stockActual: producto.stockActual,
      tipoInventario: producto.tipoInventario,
      categoriaId: producto.categoriaId.toString(),
    });

    setError("");
    setModal(true);
  };

  // ELIMINAR PRODUCTO
  const eliminarProducto = async (producto) => {
    const confirmar = window.confirm(
      `¿Deseas eliminar definitivamente "${producto.nombre}"? Esta acción no se puede deshacer.`
    );

    if (!confirmar) return;

    try {
      await api.delete(`/productos/${producto.id}`);

      alert("Producto eliminado correctamente.");

      await cargarDatos();
    } catch (err) {
      alert(
        err.response?.data?.mensaje ||
          "No se pudo eliminar el producto."
      );
    }
  };

  // BUSCAR PRODUCTOS
  const productosFiltrados = productos.filter((producto) => {
    const texto = buscar.trim().toLowerCase();

    const nombre = String(producto.nombre || "").toLowerCase();
    const codigo = String(producto.codigo || "").toLowerCase();

    return nombre.includes(texto) || codigo.includes(texto);
  });

  // ORDENAR AL HACER CLIC EN EL ENCABEZADO
  const cambiarOrden = (campo) => {
    if (campoOrden === campo) {
      setDireccionOrden((actual) =>
        actual === "asc" ? "desc" : "asc"
      );
    } else {
      setCampoOrden(campo);
      setDireccionOrden("asc");
    }
  };

  // OBTENER VALOR DE CADA COLUMNA
  const obtenerValorOrden = (producto, campo) => {
    switch (campo) {
      case "codigo":
        return producto.codigo || "";

      case "nombre":
        return producto.nombre || "";

      case "categoria":
        return producto.categoria?.nombre || "";

      case "unidad":
        return producto.unidad || "";

      case "stockActual":
        return Number(producto.stockActual || 0);

      case "stockMinimo":
        return Number(producto.stockMinimo || 0);

      case "estado":
        return Number(producto.stockActual) <= Number(producto.stockMinimo)
          ? "STOCK BAJO"
          : "DISPONIBLE";

      default:
        return "";
    }
  };

  // LISTA ORDENADA
  const productosOrdenados = [...productosFiltrados].sort((a, b) => {
    const valorA = obtenerValorOrden(a, campoOrden);
    const valorB = obtenerValorOrden(b, campoOrden);

    let resultado;

    if (typeof valorA === "number" && typeof valorB === "number") {
      resultado = valorA - valorB;
    } else {
      resultado = String(valorA).localeCompare(
        String(valorB),
        "es",
        { numeric: true, sensitivity: "base" }
      );
    }

    return direccionOrden === "asc" ? resultado : -resultado;
  });

  // PAGINACIÓN
  const totalProductos = productosOrdenados.length;
  const totalPaginas = Math.max(1, Math.ceil(totalProductos / porPagina));

  const paginaSegura = Math.min(paginaActual, totalPaginas);

  const indiceInicial = (paginaSegura - 1) * porPagina;
  const indiceFinal = Math.min(indiceInicial + porPagina, totalProductos);

  const productosPagina = productosOrdenados.slice(
    indiceInicial,
    indiceFinal
  );

  // BOTÓN DE ORDENAMIENTO
  const encabezadoOrden = (titulo, campo) => {
    const seleccionado = campoOrden === campo;

    return (
      <button
        type="button"
        className="tabla-orden-btn"
        onClick={() => cambiarOrden(campo)}
      >
        {titulo}

        {seleccionado ? (
          direccionOrden === "asc" ? (
            <ArrowUp size={14} />
          ) : (
            <ArrowDown size={14} />
          )
        ) : (
          <ArrowUpDown size={14} />
        )}
      </button>
    );
  };

  return (
    <div className="productos-page">
      {/* ENCABEZADO */}
      <div className="productos-heading">
        <div>
          <span className="eyebrow">GESTIÓN DE INVENTARIO</span>
          <h1>{inventario}</h1>
          <p>Administra los productos y sus existencias.</p>
        </div>

        <button className="producto-primary-btn" onClick={abrirNuevo}>
          <Plus size={18} />
          Nuevo producto
        </button>
      </div>

      {/* BUSCADOR */}
      <div className="productos-toolbar">
        <div className="productos-search">
          <Search size={18} />

          <input
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            placeholder="Buscar por código o nombre..."
          />
        </div>

        <div className="productos-toolbar-right">
          <span>{totalProductos} productos</span>

          <button
            className="producto-refresh"
            onClick={cargarDatos}
            title="Actualizar"
            disabled={cargando}
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </div>

      {error && !modal && (
        <div className="producto-error">{error}</div>
      )}

      {/* TABLA */}
      <div className="productos-table-container">
        <table className="productos-table">
          <thead>
            <tr>
              <th>{encabezadoOrden("CÓDIGO", "codigo")}</th>
              <th>{encabezadoOrden("PRODUCTO", "nombre")}</th>
              {/* <th>{encabezadoOrden("CATEGORÍA", "categoria")}</th> */}
              <th>{encabezadoOrden("UNIDAD", "unidad")}</th>
              <th>{encabezadoOrden("STOCK ACTUAL", "stockActual")}</th>
              {/*<th>{encabezadoOrden("STOCK MÍNIMO", "stockMinimo")}</th>*/}
              <th>{encabezadoOrden("ESTADO", "estado")}</th>
              <th>ACCIONES</th>
            </tr>
          </thead>

          <tbody>
            {cargando ? (
              <tr>
                <td colSpan="8" className="productos-empty">
                  Cargando productos...
                </td>
              </tr>
            ) : productosPagina.length === 0 ? (
              <tr>
                <td colSpan="8">
                  <div className="productos-empty">
                    <Package size={36} />
                    <strong>No hay productos registrados</strong>
                    <span>
                      Registra tu primer producto o modifica tu búsqueda.
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              productosPagina.map((producto) => (
                <tr key={producto.id}>
                  <td className="codigo-cell">{producto.codigo}</td>

                  <td>
                    <strong>{producto.nombre}</strong>

                    {producto.descripcion && (
                      <small className="producto-descripcion">
                        {producto.descripcion}
                      </small>
                    )}
                  </td>

                 {/* <td>{producto.categoria?.nombre || "—"}</td>*/}

                  <td>{producto.unidad}</td>

                  <td className="stock-cell">
                    {producto.stockActual}
                  </td>

                  {/*<td>{producto.stockMinimo}</td>*/}

                  <td>
                    <span
                      className={`stock-status ${
                        producto.stockActual <= producto.stockMinimo
                          ? "stock-low"
                          : "stock-ok"
                      }`}
                    >
                      {producto.stockActual <= producto.stockMinimo
                        ? "Stock bajo"
                        : "Disponible"}
                    </span>
                  </td>

                  <td>
                    <div className="producto-actions">
                      <button
                        type="button"
                        onClick={() => editarProducto(producto)}
                        title="Editar producto"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() => eliminarProducto(producto)}
                        title="Eliminar definitivamente"
                        className="btn-eliminar"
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

      {/* PAGINACIÓN */}
      <div className="productos-paginacion">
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
            {totalProductos === 0
              ? "0 productos"
              : `Mostrando ${indiceInicial + 1}-${indiceFinal} de ${totalProductos}`}
          </span>

          <div className="paginacion-botones">
            <button
              type="button"
              title="Página anterior"
              disabled={paginaSegura <= 1 || cargando}
              onClick={() => setPaginaActual((actual) => Math.max(1, actual - 1))}
            >
              <ChevronLeft size={18} />
              Anterior
            </button>

            <span className="pagina-numero">
              {paginaSegura} / {totalPaginas}
            </span>

            <button
              type="button"
              title="Página siguiente"
              disabled={paginaSegura >= totalPaginas || cargando}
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

      {/* MODAL */}
      {modal && (
        <div className="producto-modal-overlay">
          <div className="producto-modal">
            <div className="producto-modal-header">
              <div>
                <span className="eyebrow">GESTIÓN DE PRODUCTOS</span>
                <h2>{editando ? "Editar producto" : "Nuevo producto"}</h2>
              </div>

              <button
                className="producto-close"
                onClick={() => setModal(false)}
                type="button"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={guardarProducto}>
              <div className="producto-form-grid">
                <label>
                  Código *
                  <input
                    name="codigo"
                    value={formulario.codigo}
                    placeholder="Código automático"
                    readOnly
                  />
                </label>

                <label>
                  Nombre del producto *
                  <input
                    name="nombre"
                    value={formulario.nombre}
                    onChange={cambiarCampo}
                    placeholder="Nombre del producto"
                    required
                    maxLength={150}
                  />
                </label>

                <label>
                  Inventario
                  <input value={inventario} disabled />
                </label>

                <label>
                  Categoría *
                  <select
                    name="categoriaId"
                    value={formulario.categoriaId}
                    onChange={cambiarCampo}
                    required
                  >
                    <option value="">Seleccionar categoría</option>

                    {categorias.map((categoria) => (
                      <option key={categoria.id} value={categoria.id}>
                        {categoria.nombre}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Unidad de medida *
                  <select
                    name="unidad"
                    value={formulario.unidad}
                    onChange={cambiarCampo}
                    required
                  >
                    <option value="UNIDAD">Unidad</option>
                    <option value="UNID">UNID</option>
                    <option value="PAQ">PAQ</option>
                    <option value="CAJA">CAJA</option>
                    <option value="OTRO">OTRO</option>
                  </select>
                </label>

                <label>
                  Stock mínimo *
                  <input
                    type="number"
                    name="stockMinimo"
                    value={formulario.stockMinimo}
                    onChange={cambiarCampo}
                    min="0"
                    required
                  />
                </label>

                <label>
                  Stock inicial *
                  <input
                    type="number"
                    name="stockActual"
                    value={formulario.stockActual}
                    onChange={cambiarCampo}
                    min="0"
                    required
                  />
                </label>

                <label className="form-full">
                  Descripción
                  <textarea
                    name="descripcion"
                    value={formulario.descripcion}
                    onChange={cambiarCampo}
                    placeholder="Descripción opcional del producto"
                    rows="3"
                  />
                </label>
              </div>

              {error && <div className="producto-error">{error}</div>}

              <div className="producto-form-note">
                Ingresa la cantidad de existencias disponibles actualmente.
              </div>

              <div className="producto-modal-footer">
                <button
                  type="button"
                  className="producto-cancel-btn"
                  onClick={() => setModal(false)}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="producto-primary-btn"
                  disabled={guardando}
                >
                  {guardando
                    ? "Guardando..."
                    : editando
                      ? "Guardar cambios"
                      : "Registrar producto"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Productos;
