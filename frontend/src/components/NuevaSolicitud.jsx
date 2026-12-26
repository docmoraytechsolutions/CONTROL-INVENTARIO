
import { useEffect, useState } from "react";
import {
  Search,
  ShoppingCart,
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
  const [cantidades, setCantidades] = useState({});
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

  // ACTUALIZAR CANTIDAD DESDE LA LISTA DE PRODUCTOS
  const actualizarCantidad = (producto, valor) => {
    setError("");
    setMensaje("");

    const cantidad = valor === "" ? "" : Number(valor);

    if (cantidad !== "" && (!Number.isInteger(cantidad) || cantidad < 0)) {
      return;
    }

    if (cantidad !== "" && cantidad > producto.stockActual) {
      setError(
        `El stock disponible de ${producto.nombre} es ${producto.stockActual}.`
      );
      return;
    }

    setCantidades((actual) => ({
      ...actual,
      [producto.id]: valor,
    }));

    setCarrito((actual) => {
      const existente = actual.find(
        (item) => item.productoId === producto.id
      );

      // Si está vacío o es cero, eliminar del carrito
      if (cantidad === "" || cantidad === 0) {
        return actual.filter(
          (item) => item.productoId !== producto.id
        );
      }

      const nuevoItem = {
        productoId: producto.id,
        nombre: producto.nombre,
        codigo: producto.codigo,
        unidad: producto.unidad,
        stockActual: producto.stockActual,
        cantidad,
      };

      if (existente) {
        return actual.map((item) =>
          item.productoId === producto.id ? nuevoItem : item
        );
      }

      return [...actual, nuevoItem];
    });
  };

  // ELIMINAR PRODUCTO DEL CARRITO
  const eliminarProducto = (productoId) => {
    setCarrito((actual) =>
      actual.filter((item) => item.productoId !== productoId)
    );

    setCantidades((actual) => ({
      ...actual,
      [productoId]: "",
    }));
  };

  // ENVIAR SOLICITUD
  const enviarSolicitud = async () => {
    if (carrito.length === 0) {
      setError("Ingresa la cantidad de al menos un producto.");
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
      setCantidades({});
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
          <p>Selecciona los materiales e indica las cantidades que necesitas.</p>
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

        {/* LISTA DE PRODUCTOS */}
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
            <div className="ns-vacio">
              Cargando productos...
            </div>
          ) : productosFiltrados.length === 0 ? (
            <div className="ns-vacio">
              <Package size={32} />
              <p>No se encontraron productos.</p>
            </div>
          ) : (
            <div className="ns-lista-productos">

              {productosFiltrados.map((producto) => {
                const cantidad = cantidades[producto.id] ?? "";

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

                    <div className="ns-cantidad-producto">
                      <label>Cantidad</label>

                      <input
                        type="number"
                        min="0"
                        max={producto.stockActual}
                        step="1"
                        placeholder="0"
                        value={cantidad}
                        disabled={producto.stockActual <= 0}
                        onChange={(e) =>
                          actualizarCantidad(producto, e.target.value)
                        }
                      />
                    </div>

                  </div>
                );
              })}

            </div>
          )}

        </section>

        {/* CARRITO */}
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
              <small>Ingresa una cantidad en los productos.</small>
            </div>
          ) : (
            <div className="ns-carrito-items">

              {carrito.map((item) => (
                <div className="ns-carrito-item" key={item.productoId}>

                  <div className="ns-item-info">
                    <strong>{item.nombre}</strong>
                    <small>{item.codigo}</small>
                  </div>

                  <div className="ns-item-cantidad">
                    <strong>{item.cantidad}</strong>
                    <small>{item.unidad}</small>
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
