// Módulo de Tareas y Seguimiento: Crear tareas, asignar responsables, filtrar y actualizar estado/avance
import { useEffect, useState } from "react";
import api from "../api/axios";

const TASK_STATUSES = ["Pendiente", "En proceso", "En revisión", "Finalizada"];

function getStatusBadgeClass(status) {
  if (status === "En proceso") return "badge-en-proceso";
  if (status === "En revisión") return "badge-en-revision";
  if (status === "Finalizada") return "badge-finalizada";
  return "badge-pendiente";
}

function formatDateTime(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString("es-EC");
}

function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [projectMembers, setProjectMembers] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Filtros de la tabla
  const [filterProject, setFilterProject] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterResponsible, setFilterResponsible] = useState("");
  const [filterSearch, setFilterSearch] = useState("");

  // Formulario de crear/editar tarea
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState("");
  const [responsibleId, setResponsibleId] = useState("");
  const [status, setStatus] = useState("Pendiente");
  const [progress, setProgress] = useState(0);

  // Panel rápido de seguimiento (estado y avance)
  const [trackingTask, setTrackingTask] = useState(null);
  const [trackingStatus, setTrackingStatus] = useState("Pendiente");
  const [trackingProgress, setTrackingProgress] = useState(0);

  async function loadTasks(customFilters = null) {
    setLoading(true);
    setError("");
    try {
      const f = customFilters || {
        project_id: filterProject,
        status: filterStatus,
        responsible_id: filterResponsible,
        search: filterSearch
      };

      const params = {};
      if (f.project_id) params.project_id = f.project_id;
      if (f.status) params.status = f.status;
      if (f.responsible_id) params.responsible_id = f.responsible_id;
      if (f.search) params.search = f.search;

      const response = await api.get("/tasks", { params });
      setTasks(response.data);
    } catch (err) {
      setError("Error al cargar el listado de tareas.");
    } finally {
      setLoading(false);
    }
  }

  async function loadCatalogs() {
    try {
      const [projectsRes, usersRes] = await Promise.all([
        api.get("/projects"),
        api.get("/users")
      ]);
      setProjects(projectsRes.data);
      setUsers(usersRes.data);
    } catch (err) {
      console.error("Error cargando catálogos:", err);
    }
  }

  useEffect(() => {
    loadCatalogs();
    loadTasks({ project_id: "", status: "", responsible_id: "", search: "" });
  }, []);

  // Cargar solo los integrantes del proyecto seleccionado para el campo "Responsable"
  async function loadProjectMembers(selectedProjectId, keepResponsible = false) {
    if (!selectedProjectId) {
      setProjectMembers([]);
      if (!keepResponsible) setResponsibleId("");
      return;
    }

    setLoadingMembers(true);
    try {
      const response = await api.get(`/projects/${selectedProjectId}/members`);
      setProjectMembers(response.data);
      if (!keepResponsible) {
        setResponsibleId("");
      }
    } catch (err) {
      setProjectMembers([]);
      setError("No se pudieron cargar los integrantes del proyecto seleccionado.");
    } finally {
      setLoadingMembers(false);
    }
  }

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setProjectId("");
    setResponsibleId("");
    setProjectMembers([]);
    setStatus("Pendiente");
    setProgress(0);
  }

  function handleEditClick(task) {
    setEditingId(task.id);
    setTitle(task.title);
    setDescription(task.description || "");
    setProjectId(String(task.project_id));
    setResponsibleId(String(task.responsible_id));
    loadProjectMembers(String(task.project_id), true);
    setStatus(task.status);
    setProgress(task.progress);
    setTrackingTask(null);
    setError("");
    setSuccess("");
  }

  function handleOpenTracking(task) {
    setTrackingTask(task);
    setTrackingStatus(task.status);
    setTrackingProgress(task.progress);
    setError("");
    setSuccess("");
  }

  async function handleSubmitTask(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (progress < 0 || progress > 100) {
      setError("El porcentaje de avance debe estar entre 0 y 100.");
      return;
    }

    try {
      if (editingId) {
        await api.put(`/tasks/${editingId}`, {
          title: title.trim(),
          description: description.trim(),
          responsible_id: Number(responsibleId),
          status: status,
          progress: Number(progress)
        });
        setSuccess("Tarea actualizada correctamente.");
      } else {
        await api.post("/tasks", {
          title: title.trim(),
          description: description.trim(),
          project_id: Number(projectId),
          responsible_id: Number(responsibleId),
          status: status,
          progress: Number(progress)
        });
        setSuccess("Tarea creada correctamente.");
      }

      resetForm();
      loadTasks();
    } catch (err) {
      const message = err.response?.data?.detail || "No se pudo guardar la tarea.";
      setError(typeof message === "string" ? message : "Revise los campos de la tarea.");
    }
  }

  async function handleSaveTracking(e) {
    e.preventDefault();
    if (!trackingTask) return;

    setError("");
    setSuccess("");
    try {
      await api.patch(`/tasks/${trackingTask.id}/tracking`, {
        status: trackingStatus,
        progress: Number(trackingProgress)
      });
      setSuccess(`Seguimiento actualizado para "${trackingTask.title}".`);
      setTrackingTask(null);
      loadTasks();
    } catch (err) {
      const message = err.response?.data?.detail || "Error al actualizar el seguimiento.";
      setError(message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Tareas y Seguimiento</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Formulario de crear/editar tarea */}
      <div className="card">
        <h2>{editingId ? "Editar Tarea" : "Crear Nueva Tarea"}</h2>
        <form onSubmit={handleSubmitTask}>
          <div className="form-grid">
            <div className="form-group">
              <label>Título de la tarea</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                minLength={3}
                placeholder="Ej: Revisar manual de procedimientos"
              />
            </div>

            <div className="form-group">
              <label>Proyecto</label>
              <select
                value={projectId}
                onChange={(e) => {
                  const newProjectId = e.target.value;
                  setProjectId(newProjectId);
                  loadProjectMembers(newProjectId, false);
                }}
                disabled={editingId !== null}
                required
              >
                <option value="">-- Seleccione un proyecto --</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Responsable (solo integrantes del proyecto)</label>
              <select
                value={responsibleId}
                onChange={(e) => setResponsibleId(e.target.value)}
                disabled={!projectId || loadingMembers || projectMembers.length === 0}
                required
              >
                <option value="">
                  {!projectId
                    ? "-- Primero seleccione un proyecto --"
                    : loadingMembers
                    ? "Cargando integrantes..."
                    : projectMembers.length === 0
                    ? "-- Este proyecto no tiene integrantes --"
                    : "-- Seleccione un responsable --"}
                </option>
                {projectMembers.map((m) => (
                  <option key={m.user.id} value={m.user.id}>
                    {m.user.full_name} (@{m.user.username}) - {m.member_role}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Estado</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                {TASK_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Avance (%): {progress}%</label>
              <input
                type="number"
                min={0}
                max={100}
                value={progress}
                onChange={(e) => setProgress(Number(e.target.value))}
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
              placeholder="Detalle de la actividad a realizar..."
            />
          </div>

          <div className="actions-row">
            <button type="submit" className="btn btn-primary">
              {editingId ? "Guardar cambios" : "Crear tarea"}
            </button>
            {editingId && (
              <button type="button" className="btn btn-secondary" onClick={resetForm}>
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Panel de seguimiento rápido */}
      {trackingTask && (
        <div className="card" style={{ borderLeft: "4px solid #2563eb" }}>
          <h2>Actualizar Seguimiento: {trackingTask.title}</h2>
          <form onSubmit={handleSaveTracking} className="filters-bar">
            <select
              value={trackingStatus}
              onChange={(e) => {
                const nextStatus = e.target.value;
                setTrackingStatus(nextStatus);
                if (nextStatus === "Finalizada") {
                  setTrackingProgress(100);
                }
              }}
            >
              {TASK_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <label>Avance:</label>
              <input
                type="range"
                min={0}
                max={100}
                value={trackingProgress}
                onChange={(e) => setTrackingProgress(Number(e.target.value))}
                style={{ minWidth: "120px" }}
              />
              <strong>{trackingProgress}%</strong>
            </div>

            <button type="submit" className="btn btn-success">
              Guardar seguimiento
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setTrackingTask(null)}
            >
              Cancelar
            </button>
          </form>
        </div>
      )}

      {/* Tabla de tareas con búsqueda y filtros */}
      <div className="card">
        <h2>Listado de Tareas</h2>

        <div className="filters-bar">
          <input
            type="text"
            value={filterSearch}
            onChange={(e) => setFilterSearch(e.target.value)}
            placeholder="Buscar por título o descripción..."
          />

          <select
            value={filterProject}
            onChange={(e) => setFilterProject(e.target.value)}
          >
            <option value="">Todos los proyectos</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">Todos los estados</option>
            {TASK_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            value={filterResponsible}
            onChange={(e) => setFilterResponsible(e.target.value)}
          >
            <option value="">Todos los responsables</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.full_name}
              </option>
            ))}
          </select>

          <button className="btn btn-primary" onClick={() => loadTasks()}>
            Aplicar filtros
          </button>

          <button
            className="btn btn-secondary"
            onClick={() => {
              setFilterProject("");
              setFilterStatus("");
              setFilterResponsible("");
              setFilterSearch("");
              loadTasks({ project_id: "", status: "", responsible_id: "", search: "" });
            }}
          >
            Limpiar
          </button>
        </div>

        {loading ? (
          <p>Cargando tareas...</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tarea</th>
                  <th>Proyecto</th>
                  <th>Responsable</th>
                  <th>Estado</th>
                  <th>Avance</th>
                  <th>Creación / Modificación</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id}>
                    <td>{t.id}</td>
                    <td>
                      <strong>{t.title}</strong>
                      {t.description && (
                        <div style={{ fontSize: "12px", color: "#6b7280" }}>
                          {t.description}
                        </div>
                      )}
                    </td>
                    <td>{t.project_name || `#${t.project_id}`}</td>
                    <td>{t.responsible_name || `#${t.responsible_id}`}</td>
                    <td>
                      <span className={`badge ${getStatusBadgeClass(t.status)}`}>
                        {t.status}
                      </span>
                    </td>
                    <td>
                      <strong>{t.progress}%</strong>
                      <div className="progress-bar-bg">
                        <div
                          className="progress-bar-fill"
                          style={{ width: `${t.progress}%` }}
                        />
                      </div>
                    </td>
                    <td style={{ fontSize: "12px", color: "#4b5563" }}>
                      <div>Creada: {formatDateTime(t.created_at)}</div>
                      <div>Modif.: {formatDateTime(t.updated_at)}</div>
                    </td>
                    <td>
                      <div className="actions-row">
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleOpenTracking(t)}
                        >
                          Seguimiento
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleEditClick(t)}
                        >
                          Editar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {tasks.length === 0 && (
                  <tr>
                    <td colSpan={8}>No se encontraron tareas con esos filtros.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default TasksPage;
