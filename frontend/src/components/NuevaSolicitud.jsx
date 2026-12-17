
import { useEffect, useState } from "react";
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Send,
  Package,
  AlertCircle,
} from "lucide-react";
import api from "../services/api";
import "./NuevaSolicitud.css";

function NuevaSolicitud() {
  const [productos, setProductos] = useState([]);
  const [tipoInventario, setTipoInventario] = useState("PAPELERIA");
  const [busqueda, setBusqueda] = useState("");
  const [carrito, setCarrito] = useState([]);
  const [observacion, setObservacion] = useState("");
  const [cargando, setCargando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const cargarProductos = async () => {
    try {
      setCargando(true);
      setError("");

      const respuesta = await api.get("/productos", {
        params: { tipoInventario },
      });

      setProductos(respuesta.data);
    } catch (error) {
      setError(
        error.response?.data?.mensaje ||
        "No se pudieron cargar los productos."
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarProductos();
  }, [tipoInventario]);

  const productosFiltrados = productos.filter((producto) =>
    `${producto.codigo} ${producto.nombre} ${producto.categoria?.nombre || ""}`
      .toLowerCase()
      .includes(busqueda.toLowerCase())
  );

  const agregarProducto = (producto) => {
    setMensaje("");
    setError("");

    setCarrito((actual) => {
      const existente = actual.find((item) => item.productoId === producto.id);

      if (existente) {
        if (existente.cantidad >= producto.stockActual) {
          setError("No puedes solicitar más unidades que el stock disponible.");
          return actual;
        }

        return actual.map((item) =>
          item.productoId === producto.id
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        );
      }

      if (producto.stockActual <= 0) {
        setError("Este producto no tiene stock disponible.");
        return actual;
      }

      return [
        ...actual,
        {
          productoId: producto.id,
          nombre: producto.nombre,
          codigo: producto.codigo,
          unidad: producto.unidad,
          stockActual: producto.stockActual,
          cantidad: 1,
        },
      ];
    });
  };

  const cambiarCantidad = (productoId, cantidad) => {
    setCarrito((actual) =>
      actual.map((item) =>
        item.productoId === productoId
          ? {
              ...item,
              cantidad: Math.max(
                1,
                Math.min(Number(cantidad) || 1, item.stockActual)
              ),
            }
          : item
      )
    );
  };

  const eliminarProducto = (productoId) => {
    setCarrito((actual) =>
      actual.filter((item) => item.productoId !== productoId)
    );
  };

  const enviarSolicitud = async () => {
    if (carrito.length === 0) {
      setError("Agrega al menos un producto a tu solicitud.");
      return;
    }

    try {
      setEnviando(true);
      setError("");
      setMensaje("");

      await api.post("/solicitudes", {
        productos: carrito.map((item) => ({
          productoId: item.productoId,
          cantidad: item.cantidad,
        })),
        observacion: observacion.trim(),
      });

      setCarrito([]);
      setObservacion("");
      setMensaje("¡Tu solicitud fue enviada correctamente!");
    } catch (error) {
      setError(
        error.response?.data?.mensaje ||
        "No se pudo enviar la solicitud."
      );
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="nueva-solicitud">
      <div className="solicitud-header">
        <div>
          <span className="eyebrow">PORTAL DE PERSONAL</span>
          <h1>Nueva solicitud</h1>
          <p>Selecciona los materiales que necesitas solicitar.</p>
        </div>
      </div>

      {error && (
        <div className="ns-alerta ns-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {mensaje && (
        <div className="ns-alerta ns-exito">
          {mensaje}
        </div>
      )}

      <div className="ns-layout">
        <section className="ns-productos">
          <div className="ns-categorias">
            <button
              className={tipoInventario === "PAPELERIA" ? "activo" : ""}
              onClick={() => setTipoInventario("PAPELERIA")}
            >
              Papelería
            </button>

            <button
              className={tipoInventario === "CONSUMIBLES" ? "activo" : ""}
              onClick={() => setTipoInventario("CONSUMIBLES")}
            >
              Consumibles
            </button>
          </div>

          <div className="ns-busqueda">
            <Search size={18} />
            <input
              type="text"
              placeholder="Buscar material..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

          {cargando ? (
            <div className="ns-vacio">Cargando productos...</div>
          ) : productosFiltrados.length === 0 ? (
            <div className="ns-vacio">
              <Package size={32} />
              <p>No se encontraron productos.</p>
            </div>
          ) : (
            <div className="ns-lista-productos">
              {productosFiltrados.map((producto) => {
                const seleccionado = carrito.some(
                  (item) => item.productoId === producto.id
                );

                return (
                  <div className="ns-producto" key={producto.id}>
                    <div className="ns-producto-info">
                      <span>{producto.codigo}</span>
                      <strong>{producto.nombre}</strong>
                      <small>
                        {producto.categoria?.nombre || "Sin categoría"} ·{" "}
                        {producto.unidad}
                      </small>
                      <small>
                        Stock disponible: {producto.stockActual}
                      </small>
                    </div>

                    <button
                      className="ns-agregar"
                      onClick={() => agregarProducto(producto)}
                      disabled={
                        producto.stockActual <= 0 ||
                        (seleccionado &&
                          carrito.find(
                            (item) => item.productoId === producto.id
                          )?.cantidad >= producto.stockActual)
                      }
                    >
                      <Plus size={17} />
                      Agregar
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <aside className="ns-carrito">
          <div className="ns-carrito-titulo">
            <h2>
              <ShoppingCart size={20} />
              Mi solicitud
            </h2>
            <span>{carrito.length} productos</span>
          </div>

          {carrito.length === 0 ? (
            <div className="ns-carrito-vacio">
              <ShoppingCart size={35} />
              <p>Aún no agregaste materiales.</p>
              <small>Selecciona productos para comenzar.</small>
            </div>
          ) : (
            <div className="ns-carrito-items">
              {carrito.map((item) => (
                <div className="ns-carrito-item" key={item.productoId}>
                  <div className="ns-item-info">
                    <strong>{item.nombre}</strong>
                    <small>{item.codigo}</small>
                  </div>

                  <div className="ns-cantidad">
                    <button
                      onClick={() =>
                        cambiarCantidad(
                          item.productoId,
                          item.cantidad - 1
                        )
                      }
                    >
                      <Minus size={14} />
                    </button>

                    <input
                      type="number"
                      min="1"
                      max={item.stockActual}
                      value={item.cantidad}
                      onChange={(e) =>
                        cambiarCantidad(item.productoId, e.target.value)
                      }
                    />

                    <button
                      onClick={() =>
                        cambiarCantidad(
                          item.productoId,
                          item.cantidad + 1
                        )
                      }
                      disabled={item.cantidad >= item.stockActual}
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <button
                    className="ns-eliminar"
                    onClick={() => eliminarProducto(item.productoId)}
                    title="Eliminar producto"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="ns-observacion">
            <label>Observación (opcional)</label>
            <textarea
              rows="3"
              placeholder="Indica para qué necesitas los materiales..."
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
            />
          </div>

          <button
            className="ns-enviar"
            onClick={enviarSolicitud}
            disabled={enviando || carrito.length === 0}
          >
            <Send size={17} />
            {enviando ? "Enviando..." : "Enviar solicitud"}
          </button>

          <p className="ns-nota">
            El envío no descuenta stock. Los materiales se descontarán
            cuando el administrador registre la entrega.
          </p>
        </aside>
      </div>
    </div>
  );
}

export default NuevaSolicitud;
