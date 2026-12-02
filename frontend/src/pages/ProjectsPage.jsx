// Módulo de Proyectos e Integrantes: Crear, editar, listar, asignar integrantes y finalizar proyecto
import { useEffect, useState } from "react";
import api from "../api/axios";

function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Formulario de proyecto
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Panel de integrantes del proyecto seleccionado
  const [selectedProject, setSelectedProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [memberRole, setMemberRole] = useState("Integrante");

  async function loadProjects(searchText = search, statusVal = statusFilter) {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (searchText) params.search = searchText;
      if (statusVal) params.status = statusVal;

      const response = await api.get("/projects", { params });
      setProjects(response.data);
    } catch (err) {
      setError("Error al cargar los proyectos.");
    } finally {
      setLoading(false);
    }
  }

  async function loadUsers() {
    try {
      const response = await api.get("/users");
      setUsers(response.data);
    } catch (err) {
      console.error("Error cargando usuarios:", err);
    }
  }

  async function loadProjectMembers(project) {
    setSelectedProject(project);
    setError("");
    try {
      const response = await api.get(`/projects/${project.id}/members`);
      setMembers(response.data);
    } catch (err) {
      setError("Error al cargar los integrantes del proyecto.");
    }
  }

  useEffect(() => {
    loadProjects("", "");
    loadUsers();
  }, []);

  function resetForm() {
    setEditingId(null);
    setName("");
    setDescription("");
    setStartDate("");
    setEndDate("");
  }

  function handleEditClick(project) {
    setEditingId(project.id);
    setName(project.name);
    setDescription(project.description);
    setStartDate(project.start_date);
    setEndDate(project.end_date);
    setError("");
    setSuccess("");
  }

  async function handleSubmitProject(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (endDate < startDate) {
      setError("La fecha de finalización no puede ser anterior a la fecha de inicio.");
      return;
    }

    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        start_date: startDate,
        end_date: endDate
      };

      if (editingId) {
        await api.put(`/projects/${editingId}`, payload);
        setSuccess("Proyecto modificado correctamente.");
      } else {
        await api.post("/projects", payload);
        setSuccess("Proyecto creado correctamente.");
      }

      resetForm();
      loadProjects();
    } catch (err) {
      const message = err.response?.data?.detail || "No se pudo guardar el proyecto.";
      setError(typeof message === "string" ? message : "Revise los datos del proyecto.");
    }
  }

  async function handleFinalizeProject(project) {
    const confirmed = window.confirm(
      `¿Está seguro que desea marcar el proyecto "${project.name}" como Finalizado?`
    );
    if (!confirmed) return;

    setError("");
    setSuccess("");
    try {
      await api.patch(`/projects/${project.id}/finalize`);
      setSuccess(`El proyecto "${project.name}" fue marcado como Finalizado.`);
      loadProjects();
    } catch (err) {
      // Aquí se muestra el mensaje de la Regla de Negocio 6 cuando hay tareas sin completar
      const message =
        err.response?.data?.detail || "No se pudo finalizar el proyecto.";
      setError(message);
    }
  }

  async function handleAddMember(e) {
    e.preventDefault();
    if (!selectedProject || !selectedUserId) return;

    setError("");
    setSuccess("");
    try {
      await api.post(`/projects/${selectedProject.id}/members`, {
        user_id: Number(selectedUserId),
        member_role: memberRole.trim() || "Integrante"
      });
      setSuccess("Integrante agregado al proyecto correctamente.");
      setSelectedUserId("");
      setMemberRole("Integrante");
      loadProjectMembers(selectedProject);
      loadProjects();
    } catch (err) {
      const message = err.response?.data?.detail || "No se pudo agregar el integrante.";
      setError(message);
    }
  }

  async function handleRemoveMember(userId) {
    if (!selectedProject) return;
    const confirmed = window.confirm("¿Desea quitar a este integrante del proyecto?");
    if (!confirmed) return;

    setError("");
    setSuccess("");
    try {
      await api.delete(`/projects/${selectedProject.id}/members/${userId}`);
      setSuccess("Integrante eliminado del proyecto.");
      loadProjectMembers(selectedProject);
      loadProjects();
    } catch (err) {
      setError("No se pudo eliminar el integrante.");
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Proyectos e Integrantes</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Formulario de crear/editar proyecto */}
      <div className="card">
        <h2>{editingId ? "Editar Proyecto" : "Crear Nuevo Proyecto"}</h2>
        <form onSubmit={handleSubmitProject}>
          <div className="form-grid">
            <div className="form-group">
              <label>Nombre del proyecto</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={3}
                placeholder="Ej: Acreditación ISO 17025"
              />
            </div>

            <div className="form-group">
              <label>Fecha de inicio</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Fecha de finalización</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Descripción</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              minLength={3}
              placeholder="Describa brevemente el objetivo del proyecto..."
            />
          </div>

          <div className="actions-row">
            <button type="submit" className="btn btn-primary">
              {editingId ? "Guardar cambios" : "Crear proyecto"}
            </button>
            {editingId && (
              <button type="button" className="btn btn-secondary" onClick={resetForm}>
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Tabla de proyectos */}
      <div className="card">
        <h2>Listado de Proyectos</h2>

        <div className="filters-bar">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre o descripción..."
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Todos los estados</option>
            <option value="Activo">Activo</option>
            <option value="Finalizado">Finalizado</option>
          </select>
          <button
            className="btn btn-primary"
            onClick={() => loadProjects(search, statusFilter)}
          >
            Filtrar
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => {
              setSearch("");
              setStatusFilter("");
              loadProjects("", "");
            }}
          >
            Limpiar
          </button>
        </div>

        {loading ? (
          <p>Cargando proyectos...</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Proyecto</th>
                  <th>Fechas</th>
                  <th>Integrantes</th>
                  <th>Tareas / Avance</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td>
                      <strong>{p.name}</strong>
                      <div style={{ fontSize: "12px", color: "#6b7280" }}>
                        {p.description}
                      </div>
                    </td>
                    <td>
                      {p.start_date} <br /> a {p.end_date}
                    </td>
                    <td>{p.members_count}</td>
                    <td>
                      {p.completed_tasks_count} / {p.tasks_count} ({p.average_progress}%)
                      <div className="progress-bar-bg">
                        <div
                          className="progress-bar-fill"
                          style={{ width: `${p.average_progress}%` }}
                        />
                      </div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          p.status === "Finalizado" ? "badge-finalizado" : "badge-activo"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td>
                      <div className="actions-row">
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleEditClick(p)}
                        >
                          Editar
                        </button>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => loadProjectMembers(p)}
                        >
                          Integrantes
                        </button>
                        {p.status !== "Finalizado" && (
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => handleFinalizeProject(p)}
                          >
                            Finalizar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {projects.length === 0 && (
                  <tr>
                    <td colSpan={7}>No hay proyectos registrados todavía.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Panel de gestión de integrantes del proyecto seleccionado */}
      {selectedProject && (
        <div className="card">
          <div className="page-header" style={{ marginBottom: "12px" }}>
            <h2>Integrantes de: {selectedProject.name}</h2>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setSelectedProject(null)}
            >
              Cerrar panel
            </button>
          </div>

          <form onSubmit={handleAddMember} className="filters-bar">
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              required
            >
              <option value="">-- Seleccione un usuario --</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name} (@{u.username})
                </option>
              ))}
            </select>

            <input
              type="text"
              value={memberRole}
              onChange={(e) => setMemberRole(e.target.value)}
              placeholder="Rol en el proyecto (Ej: Líder, Evaluador)"
              required
            />

            <button type="submit" className="btn btn-primary">
              Agregar integrante
            </button>
          </form>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Nombre Completo</th>
                  <th>Correo</th>
                  <th>Rol en el Proyecto</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.id}>
                    <td>{m.user.username}</td>
                    <td>{m.user.full_name}</td>
                    <td>{m.user.email}</td>
                    <td>{m.member_role}</td>
                    <td>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleRemoveMember(m.user_id)}
                      >
                        Quitar
                      </button>
                    </td>
                  </tr>
                ))}
                {members.length === 0 && (
                  <tr>
                    <td colSpan={5}>Este proyecto aún no tiene integrantes asignados.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProjectsPage;
