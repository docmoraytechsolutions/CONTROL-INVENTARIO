
import { useEffect, useState } from "react";
import {
  Users,
  Plus,
  Search,
  Pencil,
  UserCheck,
  UserX,
  Trash2,
  X,
  RefreshCw,
} from "lucide-react";

import api from "../services/api";
import "./Personal.css";

function Personal() {
  const [personal, setPersonal] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("TODOS");
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState(null);

  const [formulario, setFormulario] = useState({
    nombreCompleto: "",
    area: "",
    cargo: "",
  });

  // CARGAR PERSONAL
  const cargarPersonal = async () => {
    try {
      setCargando(true);

      const respuesta = await api.get("/personal");
      setPersonal(respuesta.data);
    } catch (error) {
      console.error("Error al cargar personal:", error);
      alert(
        error.response?.data?.mensaje ||
          "No se pudo cargar el personal."
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarPersonal();
  }, []);

  // CONTADORES
  const activos = personal.filter((p) => p.activo).length;
  const inactivos = personal.filter((p) => !p.activo).length;

  // BUSCADOR Y FILTROS
  const personalFiltrado = personal.filter((persona) => {
    const texto = busqueda.trim().toLowerCase();

    const coincideBusqueda =
      persona.codigo?.toLowerCase().includes(texto) ||
      persona.nombreCompleto?.toLowerCase().includes(texto) ||
      persona.area?.toLowerCase().includes(texto) ||
      persona.cargo?.toLowerCase().includes(texto);

    const coincideEstado =
      filtroEstado === "TODOS" ||
      (filtroEstado === "ACTIVOS" && persona.activo) ||
      (filtroEstado === "INACTIVOS" && !persona.activo);

    return coincideBusqueda && coincideEstado;
  });

  // LIMPIAR FORMULARIO
  const limpiarFormulario = () => {
    setFormulario({
      nombreCompleto: "",
      area: "",
      cargo: "",
    });
    setEditando(null);
  };

  // NUEVO PERSONAL
  const nuevoPersonal = () => {
    limpiarFormulario();
    setModalAbierto(true);
  };

  // EDITAR PERSONAL
  const editarPersonal = (persona) => {
    setEditando(persona.id);

    setFormulario({
      nombreCompleto: persona.nombreCompleto || "",
      area: persona.area || "",
      cargo: persona.cargo || "",
    });

    setModalAbierto(true);
  };

  // CAMBIAR CAMPOS
  const cambiarCampo = (e) => {
    const { name, value } = e.target;

    setFormulario((actual) => ({
      ...actual,
      [name]: value,
    }));
  };

  // GUARDAR PERSONAL
  const guardarPersonal = async (e) => {
    e.preventDefault();

    if (!formulario.nombreCompleto.trim()) {
      alert("Ingresa el nombre completo.");
      return;
    }

    try {
      setGuardando(true);

      if (editando !== null) {
        await api.put(`/personal/${editando}`, formulario);
        alert("Personal actualizado correctamente.");
      } else {
        await api.post("/personal", formulario);
        alert("Personal registrado correctamente.");
      }

      setModalAbierto(false);
      limpiarFormulario();

      await cargarPersonal();
    } catch (error) {
      console.error("Error al guardar personal:", error);

      alert(
        error.response?.data?.mensaje ||
          "No se pudo guardar el personal."
      );
    } finally {
      setGuardando(false);
    }
  };

  // ELIMINAR PERSONAL
  const eliminarPersonal = async (persona) => {
    const confirmar = window.confirm(
      `¿Deseas eliminar definitivamente a ${persona.nombreCompleto} (${persona.codigo})?`
    );

    if (!confirmar) return;

    try {
      await api.delete(`/personal/${persona.id}`);

      alert("Personal eliminado correctamente.");

      await cargarPersonal();
    } catch (error) {
      console.error("Error al eliminar personal:", error);

      alert(
        error.response?.data?.mensaje ||
          "No se pudo eliminar el personal."
      );
    }
  };

  // ACTIVAR / DESACTIVAR
  const cambiarEstado = async (persona) => {
    const nuevoEstado = !persona.activo;

    const confirmar = window.confirm(
      `¿Deseas ${
        nuevoEstado ? "activar" : "desactivar"
      } a ${persona.nombreCompleto}?`
    );

    if (!confirmar) return;

    try {
      await api.patch(`/personal/${persona.id}/estado`, {
        activo: nuevoEstado,
      });

      await cargarPersonal();
    } catch (error) {
      console.error("Error al cambiar estado:", error);

      alert(
        error.response?.data?.mensaje ||
          "No se pudo cambiar el estado."
      );
    }
  };

  return (
    <div className="personal-page">
      {/* ENCABEZADO */}
      <div className="personal-encabezado">
        <div>
          <span className="eyebrow">GESTIÓN DE INVENTARIO</span>
          <h1>Personal</h1>
          <p>
            Administra los trabajadores que reciben materiales
            del almacén.
          </p>
        </div>

        <button
          type="button"
          className="personal-btn-nuevo"
          onClick={nuevoPersonal}
        >
          <Plus size={18} />
          Nuevo personal
        </button>
      </div>

      {/* RESUMEN */}
      <div className="personal-resumen">
        <div className="personal-resumen-card">
          <div className="personal-resumen-icon total">
            <Users size={22} />
          </div>
          <div>
            <span>Total registrado</span>
            <strong>{personal.length}</strong>
          </div>
        </div>

        <div className="personal-resumen-card">
          <div className="personal-resumen-icon activo">
            <UserCheck size={22} />
          </div>
          <div>
            <span>Personal activo</span>
            <strong>{activos}</strong>
          </div>
        </div>

        <div className="personal-resumen-card">
          <div className="personal-resumen-icon inactivo">
            <UserX size={22} />
          </div>
          <div>
            <span>Personal inactivo</span>
            <strong>{inactivos}</strong>
          </div>
        </div>
      </div>

      {/* TABLA */}
      <div className="personal-listado">
        <div className="personal-listado-header">
          <div>
            <h2>Directorio de personal</h2>
            <p>Listado de trabajadores registrados.</p>
          </div>

          <button
            type="button"
            className="personal-btn-recargar"
            onClick={cargarPersonal}
            title="Actualizar listado"
            disabled={cargando}
          >
            <RefreshCw size={17} />
          </button>
        </div>

        {/* BUSCADOR Y FILTROS */}
        <div className="personal-controles">
          <div className="personal-buscador">
            <Search size={18} />

            <input
              type="text"
              placeholder="Buscar por código, nombre, área o cargo..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />

            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda("")}
                title="Limpiar búsqueda"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="personal-filtros">
            <button
              type="button"
              className={filtroEstado === "TODOS" ? "activo" : ""}
              onClick={() => setFiltroEstado("TODOS")}
            >
              Todos
            </button>

            <button
              type="button"
              className={filtroEstado === "ACTIVOS" ? "activo" : ""}
              onClick={() => setFiltroEstado("ACTIVOS")}
            >
              Activos
            </button>

            <button
              type="button"
              className={filtroEstado === "INACTIVOS" ? "activo" : ""}
              onClick={() => setFiltroEstado("INACTIVOS")}
            >
              Inactivos
            </button>
          </div>
        </div>

        {/* TABLA */}
        <div className="personal-tabla-contenedor">
          <table className="personal-tabla">
            <thead>
              <tr>
                <th>CÓDIGO</th>
                <th>NOMBRE COMPLETO</th>
                <th>ÁREA</th>
                <th>CARGO</th>
                <th>ESTADO</th>
                <th>ACCIONES</th>
              </tr>
            </thead>

            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="6" className="personal-vacio">
                    Cargando personal...
                  </td>
                </tr>
              ) : personalFiltrado.length === 0 ? (
                <tr>
                  <td colSpan="6" className="personal-vacio">
                    <Users size={30} />
                    <strong>No se encontraron registros</strong>
                    <span>
                      Registra personal o modifica tu búsqueda.
                    </span>
                  </td>
                </tr>
              ) : (
                personalFiltrado.map((persona) => (
                  <tr key={persona.id}>
                    <td>
                      <span className="personal-codigo">
                        {persona.codigo}
                      </span>
                    </td>

                    <td>
                      <strong>{persona.nombreCompleto}</strong>
                    </td>

                    <td>{persona.area || "—"}</td>

                    <td>{persona.cargo || "—"}</td>

                    <td>
                      <span
                        className={`personal-estado ${
                          persona.activo ? "activo" : "inactivo"
                        }`}
                      >
                        {persona.activo ? "ACTIVO" : "INACTIVO"}
                      </span>
                    </td>

                    <td>
                      <div className="personal-acciones">
                        <button
                          type="button"
                          title="Editar personal"
                          onClick={() => editarPersonal(persona)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          title={
                            persona.activo
                              ? "Desactivar personal"
                              : "Activar personal"
                          }
                          className={
                            persona.activo
                              ? "personal-btn-desactivar"
                              : "personal-btn-activar"
                          }
                          onClick={() => cambiarEstado(persona)}
                        >
                          {persona.activo ? (
                            <UserX size={16} />
                          ) : (
                            <UserCheck size={16} />
                          )}
                        </button>

                        <button
                          type="button"
                          title="Eliminar personal"
                          className="personal-btn-eliminar"
                          onClick={() => eliminarPersonal(persona)}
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

        <div className="personal-pie-tabla">
          Mostrando {personalFiltrado.length} de {personal.length} registros
        </div>
      </div>

      {/* MODAL */}
      {modalAbierto && (
        <div
          className="personal-modal-fondo"
          onMouseDown={(e) => {
            if (
              e.target === e.currentTarget &&
              !guardando
            ) {
              setModalAbierto(false);
            }
          }}
        >
          <div className="personal-modal">
            <div className="personal-modal-header">
              <div>
                <h2>
                  {editando !== null
                    ? "Editar personal"
                    : "Registrar personal"}
                </h2>
                <p>Completa los datos del trabajador.</p>
              </div>

              <button
                type="button"
                onClick={() => setModalAbierto(false)}
                disabled={guardando}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={guardarPersonal}>
              {editando === null && (
                <div className="personal-codigo-info">
                  <Users size={19} />
                  <span>
                    El código del personal se generará automáticamente.
                  </span>
                </div>
              )}

              <div className="personal-campo">
                <label>Nombre completo *</label>
                <input
                  type="text"
                  name="nombreCompleto"
                  value={formulario.nombreCompleto}
                  onChange={cambiarCampo}
                  placeholder="Ej. Juan Pérez"
                  maxLength={150}
                  required
                  autoFocus
                />
              </div>

                <div className="personal-campo">
                <label>Área</label>
                <select
                    name="area"
                    value={formulario.area}
                    onChange={cambiarCampo}
                >
                    <option value="">Seleccionar área</option>
                    <option value="ADMINISTRACION">ADMINISTRACIÓN</option>
                    <option value="VENTAS">VENTAS</option>
                    <option value="DOCUMENTACIÓN">DOCUMENTACIÓN</option>
                    <option value="TÉCNICOS">TÉCNICOS</option>
                    <option value="MARKETING">MARKETING</option>
                </select>
                </div>

                <div className="personal-campo">
                <label>Cargo</label>
                <select
                    name="cargo"
                    value={formulario.cargo}
                    onChange={cambiarCampo}
                >
                    <option value="">Seleccionar cargo</option>
                    <option value="ASISTENTE ADMINISTRATIVA">ASISTENTE ADMINISTRATIVA</option>
                    <option value="ASESORA DE VENTAS">ASESORA DE VENTAS</option>
                    <option value="TÉCNICOS">TÉCNICOS</option>
                    <option value="MARKETING">MARKETING</option>
                    <option value="ADMINISTRADOR">ADMINISTRADOR</option>
                    <option value="ANALISTA DE PROCESOS">ANALISTA DE PROCESOS</option>
                </select>
                </div>

              <div className="personal-modal-acciones">
                <button
                  type="button"
                  className="personal-btn-cancelar"
                  onClick={() => setModalAbierto(false)}
                  disabled={guardando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="personal-btn-guardar"
                  disabled={guardando}
                >
                  {guardando
                    ? "Guardando..."
                    : editando !== null
                      ? "Guardar cambios"
                      : "Registrar personal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Personal;
