
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Package,
  FileText,
  Users,
  History,
  Bell,
  Menu,
  Boxes,
  ChevronRight,
  ClipboardList,
  ShoppingCart,
  AlertTriangle,
  LogOut,
  RefreshCw,
} from "lucide-react";

import "./App.css";
import Productos from "./components/Productos";
import Movimientos from "./components/Movimientos";
import Personal from "./components/Personal";
import Login from "./components/Login";
import api from "./services/api";
import SolicitudesAdmin from "./components/SolicitudesAdmin";
import ConsultarStock from "./components/ConsultarStock";
import NuevaSolicitud from "./components/NuevaSolicitud";
import MisSolicitudes from "./components/MisSolicitudes";
import MiPerfil from "./components/MiPerfil";
import InicioPersonal from "./components/InicioPersonal";
function App() {
const [seccion, setSeccion] = useState(() => {
  const token = localStorage.getItem("token");
  const usuarioGuardado = localStorage.getItem("usuario");

  if (token && usuarioGuardado) {
    try {
      const usuario = JSON.parse(usuarioGuardado);
      return usuario.rol === "ADMIN"
        ? "Inicio"
        : "Inicio";
    } catch {
      return "Inicio";
    }
  }

  return "Inicio";
});  
const [usuarioActual, setUsuarioActual] = useState(() => {
  try {
    const usuarioGuardado = localStorage.getItem("usuario");
    const token = localStorage.getItem("token");

    return token && usuarioGuardado
      ? JSON.parse(usuarioGuardado)
      : null;
  } catch {
    return null;
  }
});
useEffect(() => {
  if (usuarioActual) {
    setSeccion("Inicio");
    setInventario("PAPELERÍA");
  }
}, [usuarioActual]);
const cerrarSesion = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("usuario");
  setUsuarioActual(null);
};
  const [inventario, setInventario] = useState("PAPELERÍA");
  const [menuAbierto, setMenuAbierto] = useState(true);

  const [productos, setProductos] = useState([]);
  const [movimientos, setMovimientos] = useState([]);
  const [cargandoInicio, setCargandoInicio] = useState(false);
  const [errorInicio, setErrorInicio] = useState("");

  // Obtener datos reales de la base de datos
  const cargarInicio = async () => {
    setCargandoInicio(true);
    setErrorInicio("");

    try {
      const [respuestaProductos, respuestaMovimientos] =
        await Promise.allSettled([
          api.get("/productos"),
          api.get("/movimientos"),
        ]);

      if (respuestaProductos.status === "fulfilled") {
        const datos = respuestaProductos.value.data;
        const lista = Array.isArray(datos)
          ? datos
          : datos.productos || datos.data || [];

        setProductos(lista);
      } else {
        throw new Error("No se pudieron cargar los productos.");
      }

      if (respuestaMovimientos.status === "fulfilled") {
        const datos = respuestaMovimientos.value.data;
        const lista = Array.isArray(datos)
          ? datos
          : datos.movimientos || datos.data || [];

        setMovimientos(lista);
      } else {
        setMovimientos([]);
      }
    } catch (error) {
      console.error("Error al cargar el inicio:", error);
      setErrorInicio("No se pudieron cargar los datos del inventario.");
    } finally {
      setCargandoInicio(false);
    }
  };

useEffect(() => {
  if (usuarioActual?.rol === "ADMIN") {
    cargarInicio();
  }
}, [usuarioActual]);

  // Productos activos
  const productosActivos = productos.filter(
    (producto) => producto.activo !== false
  );

  // Productos que necesitan reposición
  const listaCompras = productosActivos.filter((producto) => {
    const stock = Number(producto.stockActual ?? 0);
    const minimo = Number(producto.stockMinimo ?? 0);

    return stock <= minimo;
  });

const opciones =
  usuarioActual?.rol === "ADMIN"
    ? [
        { nombre: "Inicio", icono: LayoutDashboard },
        { nombre: "Personal", icono: Users },
        { nombre: "Movimientos", icono: History },
        { nombre: "Solicitudes", icono: ClipboardList },
      ]
    : [
        { nombre: "Inicio", icono: LayoutDashboard },
        { nombre: "Consultar stock", icono: Package },
        { nombre: "Nueva solicitud", icono: ClipboardList },
        { nombre: "Mis solicitudes", icono: History },
        { nombre: "Mi perfil", icono: Users },
      ];

  const cambiarSeccion = (nombre) => {
    setSeccion(nombre);

    if (nombre === "Inicio" && usuarioActual?.rol === "ADMIN") {
      cargarInicio();
    }
  };

  const cambiarInventario = (tipo) => {
    setInventario(tipo);
    setSeccion("Productos");
  };

  const inventarios = [
    {
      nombre: "PAPELERÍA",
      descripcion: "Control de útiles, artículos y materiales de oficina.",
      icono: FileText,
      clase: "stationery",
      numero: "01",
    },
    {
      nombre: "CONSUMIBLES",
      descripcion: "Control de tintas, tóner y materiales de consumo.",
      icono: Package,
      clase: "consumables",
      numero: "02",
    },
  ];

  const renderInicio = () => (
    <>
      <div className="welcome-section">
        <div>
          <span className="eyebrow">PANEL DE CONTROL</span>
          <h1>Bienvenido al inventario</h1>
          <p>
            Administra los materiales, existencias y movimientos
            de tu organización.
          </p>
        </div>

        <div className="welcome-icon">
          <Boxes size={42} />
        </div>
      </div>

      <div className="section-heading">
        <div>
          <h2>Áreas de inventario</h2>
          <p>Selecciona el inventario que deseas administrar.</p>
        </div>
      </div>

      <div className="inventory-cards">
        {inventarios.map((item) => {
          const Icono = item.icono;

          return (
            <button
              key={item.nombre}
              className={`inventory-card ${item.clase}`}
              onClick={() => cambiarInventario(item.nombre)}
            >
              <div className="inventory-card-top">
                <div className="inventory-icon">
                  <Icono size={27} />
                </div>
                <ChevronRight size={21} />
              </div>

              <div>
                <span className="card-tag">
                  INVENTARIO {item.numero}
                </span>
                <h3>{item.nombre}</h3>
                <p>{item.descripcion}</p>
              </div>

              <div className="inventory-card-footer">
                <span>Ingresar al inventario</span>
                <ChevronRight size={17} />
              </div>
            </button>
          );
        })}
      </div>

      <div className="section-heading summary-heading">
        <div>
          <h2>Resumen general</h2>
          <p>Indicadores actualizados desde la base de datos.</p>
        </div>

        <button
          className="icon-button"
          onClick={cargarInicio}
          title="Actualizar información"
          disabled={cargandoInicio}
        >
          <RefreshCw
            size={18}
            className={cargandoInicio ? "girando" : ""}
          />
        </button>
      </div>

      {errorInicio && (
        <div className="inicio-error">
          <AlertTriangle size={18} />
          <span>{errorInicio}</span>
          <button onClick={cargarInicio}>Reintentar</button>
        </div>
      )}

      <div className="summary-grid">
        <div className="summary-card">
          <div className="summary-icon purple">
            <Package size={21} />
          </div>
          <span>Total de productos</span>
          <strong>
            {cargandoInicio ? "..." : productosActivos.length}
          </strong>
          <small>Productos registrados</small>
        </div>

        <div className="summary-card">
          <div className="summary-icon red">
            <Bell size={21} />
          </div>
          <span>Stock bajo</span>
          <strong>
            {cargandoInicio ? "..." : listaCompras.length}
          </strong>
          <small>Productos por reponer</small>
        </div>
      </div>

      {/* LISTA DE COMPRAS */}
      <div className="lista-compras-panel">
        <div className="lista-compras-header">
          <div className="lista-compras-titulo">
            <div className="lista-compras-icono">
              <ShoppingCart size={22} />
            </div>

            <div>
              <h2>Lista de compras</h2>
              <p>Productos que necesitan reposición.</p>
            </div>
          </div>

          <span className="lista-compras-contador">
            {cargandoInicio ? "..." : listaCompras.length}
          </span>
        </div>

        <div className="lista-compras-contenido">
          {cargandoInicio ? (
            <div className="lista-compras-vacia">
              <RefreshCw size={25} className="girando" />
              <span>Cargando productos...</span>
            </div>
          ) : listaCompras.length === 0 ? (
            <div className="lista-compras-vacia">
              <ClipboardList size={34} />
              <strong>No hay productos pendientes de compra</strong>
              <span>Todos los productos tienen existencias suficientes.</span>
            </div>
          ) : (
            <div className="lista-compras-items">
              {listaCompras.map((producto) => (
                <div
                  className="lista-compra-item"
                  key={producto.id}
                >
                  <div className="lista-compra-check">
                    <ShoppingCart size={17} />
                  </div>

                  <div className="lista-compra-datos">
                    <strong>{producto.nombre}</strong>
                    <span>
                      {producto.tipoInventario === "PAPELERIA"
                        ? "Papelería"
                        : producto.tipoInventario === "CONSUMIBLES"
                        ? "Consumibles"
                        : producto.tipoInventario}
                    </span>
                  </div>

                  <AlertTriangle
                    size={18}
                    className="lista-compra-alerta"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* MOVIMIENTOS RECIENTES */}
      <div className="activity-placeholder">
        <div className="activity-title">
          <div>
            <h2>Actividad reciente</h2>
            <p>Últimos movimientos del inventario.</p>
          </div>
          <History size={21} />
        </div>

        {movimientos.length === 0 ? (
          <div className="empty-state">
            <ClipboardList size={35} />
            <strong>Sin movimientos registrados</strong>
            <span>
              Aquí aparecerá el historial de entradas y salidas.
            </span>
          </div>
        ) : (
          <div className="inicio-movimientos">
            {[...movimientos]
              .sort(
                (a, b) =>
                  new Date(b.createdAt).getTime() -
                  new Date(a.createdAt).getTime()
              )
              .slice(0, 5)
              .map((movimiento) => (
                <div className="inicio-movimiento-item" key={movimiento.id}>
                  <div
                    className={`inicio-movimiento-icono ${
                      movimiento.tipo === "ENTRADA"
                        ? "entrada"
                        : "salida"
                    }`}
                  >
                    {movimiento.tipo === "ENTRADA" ? "+" : "−"}
                  </div>

                  <div className="inicio-movimiento-datos">
                    <strong>
                      {movimiento.producto?.nombre ||
                        movimiento.productoNombre ||
                        "Producto"}
                    </strong>
                    <span>
                      {movimiento.tipo} · {movimiento.cantidad} unidades
                    </span>
                  </div>

                  <small>
                    {movimiento.createdAt &&
                    !isNaN(new Date(movimiento.createdAt).getTime())
                      ? new Date(movimiento.createdAt).toLocaleDateString(
                          "es-PE"
                        )
                      : ""}
                  </small>
                </div>
              ))}
          </div>
        )}
      </div>
    </>
  );

  const renderContenido = () => {

    // PANEL DEL ADMINISTRADOR
    if (usuarioActual?.rol === "ADMIN") {
      switch (seccion) {
        case "Inicio":
          return renderInicio();

        case "Productos":
          return <Productos inventario={inventario} />;

        case "Movimientos":
          return <Movimientos />;
        case "Solicitudes":
          return <SolicitudesAdmin />;
        case "Personal":
          return <Personal />;

        default:
          return (
            <div className="module-page">
              <span className="eyebrow">GESTIÓN DE INVENTARIO</span>
              <h1>{seccion}</h1>
              <p className="module-description">
                Este módulo estará disponible próximamente.
              </p>
            </div>
          );
      }
    }

    // PORTAL DEL PERSONAL
    switch (seccion) {
      case "Inicio":
        return <InicioPersonal usuario={usuarioActual} />;

      case "Consultar stock":
          return <ConsultarStock />;
      case "Nueva solicitud":
         return <NuevaSolicitud />;
      case "Mis solicitudes":
          return <MisSolicitudes />;

      case "Mi perfil":
        return <MiPerfil />;

      default:
        return null;
    }
  };
if (!usuarioActual) {
  return <Login onLogin={setUsuarioActual} />;
}
  return (
    <div className="app-container">
      <aside className={`sidebar ${menuAbierto ? "" : "sidebar-closed"}`}>
        <div className="brand">
          <div className="brand-icon">
            <Boxes size={25} />
          </div>

          {menuAbierto && (
            <div className="brand-text">
              <h2>INVENTARIO</h2>
              <span>Sistema de control</span>
            </div>
          )}
        </div>

        <div className="sidebar-content">
          {menuAbierto && (
            <p className="menu-label">MENÚ PRINCIPAL</p>
          )}

          <nav className="nav-menu">
            {opciones.map((opcion) => {
              const Icono = opcion.icono;

              return (
                <button
                  key={opcion.nombre}
                  className={`nav-item ${
                    seccion === opcion.nombre ? "active" : ""
                  }`}
                  onClick={() => cambiarSeccion(opcion.nombre)}
                  title={opcion.nombre}
                >
                  <Icono size={19} />
                  {menuAbierto && <span>{opcion.nombre}</span>}
                </button>
              );
            })}
          </nav>

         {menuAbierto && usuarioActual?.rol === "ADMIN" && (
          <>
            <p className="menu-label inventory-label">
              INVENTARIOS
            </p>

            {inventarios.map((item) => {
              const Icono = item.icono;

              return (
                <button
                  key={item.nombre}
                  className={`nav-item ${
                    inventario === item.nombre && seccion === "Productos"
                      ? "active"
                      : ""
                  }`}
                  onClick={() => cambiarInventario(item.nombre)}
                >
                  <Icono size={19} />
                  <span>
                    {item.nombre === "PAPELERÍA"
                      ? "Papelería"
                      : "Consumibles"}
                  </span>
                </button>
              );
            })}
          </>
        )}
        </div>

        {menuAbierto && (
          <div className="sidebar-footer">
            <div className="user-avatar">
              {usuarioActual.nombre?.charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{usuarioActual.nombre}</strong>
              <span>
                {usuarioActual.rol === "ADMIN"
                  ? "Panel de administración"
                  : "Portal de personal"}
              </span>
            </div>
          </div>
        )}
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button
            className="icon-button"
            onClick={() => setMenuAbierto((actual) => !actual)}
            aria-label="Abrir o cerrar menú"
          >
            <Menu size={21} />
          </button>

          <div className="breadcrumb">
            <span className="breadcrumb-home">
              Sistema de inventario
            </span>
            <ChevronRight size={15} />
            <strong className="breadcrumb-current">{seccion}</strong>
          </div>

          
          <div className="topbar-actions">
            <button
              className="icon-button notification-button"
              aria-label="Notificaciones"
            >
              <Bell size={20} />
              {listaCompras.length > 0 && (
                <span className="notification-dot"></span>
              )}
            </button>

            <div className="top-avatar">
              {usuarioActual.nombre?.charAt(0).toUpperCase()}
            </div>

           <button
              className="btn-cerrar-sesion"
              onClick={cerrarSesion}
              title="Cerrar sesión"
            >
              <LogOut size={18} />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </header>

        <div className="page-content">
          {renderContenido()}
        </div>
      </main>
    </div>
  );
}

export default App;
