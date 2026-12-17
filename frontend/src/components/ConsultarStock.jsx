
import { useEffect, useState } from "react";
import { Search, Package, RefreshCw, AlertCircle } from "lucide-react";
import api from "../services/api";
import "./ConsultarStock.css";

function ConsultarStock() {
  const [productos, setProductos] = useState([]);
  const [tipoInventario, setTipoInventario] = useState("PAPELERIA");
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  const cargarProductos = async () => {
    try {
      setCargando(true);
      setError("");

      const respuesta = await api.get("/productos", {
        params: {
          tipoInventario,
          buscar: busqueda,
        },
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

  return (
    <div className="consultar-stock">
      <div className="stock-header">
        <div>
          <span className="eyebrow">PORTAL DE PERSONAL</span>
          <h1>Consultar stock</h1>
          <p>
            Consulta los materiales disponibles en el inventario.
          </p>
        </div>

        <button
          className="stock-refresh"
          onClick={cargarProductos}
          disabled={cargando}
        >
          <RefreshCw size={17} />
          Actualizar
        </button>
      </div>

      <div className="stock-filtros">
        <div className="stock-tabs">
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

        <div className="stock-busqueda">
          <Search size={18} />
          <input
            type="text"
            placeholder="Buscar por código, nombre o categoría..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="stock-error">
          <AlertCircle size={19} />
          {error}
        </div>
      )}

      <div className="stock-resumen">
        <Package size={20} />
        <span>
          {productosFiltrados.length} productos encontrados
        </span>
      </div>

      {cargando ? (
        <div className="stock-vacio">
          Cargando productos...
        </div>
      ) : productosFiltrados.length === 0 ? (
        <div className="stock-vacio">
          <Package size={35} />
          <h3>No se encontraron productos</h3>
          <p>Prueba con otra búsqueda o categoría.</p>
        </div>
      ) : (
        <div className="stock-tabla-contenedor">
          <table className="stock-tabla">
            <thead>
              <tr>
                <th>Código</th>
                <th>Producto</th>
                 {/* <th>Categoría</th>*/}
                <th>Unidad</th>
                <th>Stock disponible</th>
              </tr>
            </thead>

            <tbody>
              {productosFiltrados.map((producto) => (
                <tr key={producto.id}>
                  <td>{producto.codigo}</td>
                  <td>
                    <strong>{producto.nombre}</strong>
                  </td>
                  {/* <td>{producto.categoria?.nombre || "Sin categoría"}</td> */}
                  <td>{producto.unidad}</td>
                  <td>
                    <span
                      className={`stock-cantidad ${
                        producto.stockActual <= producto.stockMinimo
                          ? "stock-bajo"
                          : "stock-normal"
                      }`}
                    >
                      {producto.stockActual}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ConsultarStock;
