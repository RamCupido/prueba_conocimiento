// Módulo de Usuarios: Listar, buscar, registrar y editar usuarios
import { useEffect, useState } from "react";
import api from "../api/axios";

function UsersPage() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Estado del formulario (crear o editar)
  const [editingId, setEditingId] = useState(null);
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("member");
  const [isActive, setIsActive] = useState(true);

  // Verificar si el usuario conectado es admin
  const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
  const isAdmin = currentUser.role === "admin";

  async function loadUsers(searchText = search) {
    setLoading(true);
    setError("");
    try {
      const params = searchText ? { search: searchText } : {};
      const response = await api.get("/users", { params });
      setUsers(response.data);
    } catch (err) {
      setError("Error al cargar la lista de usuarios.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers("");
  }, []);

  function resetForm() {
    setEditingId(null);
    setUsername("");
    setFullName("");
    setEmail("");
    setPassword("");
    setRole("member");
    setIsActive(true);
  }

  function handleEditClick(user) {
    setEditingId(user.id);
    setUsername(user.username);
    setFullName(user.full_name);
    setEmail(user.email);
    setPassword("");
    setRole(user.role);
    setIsActive(user.is_active);
    setError("");
    setSuccess("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      if (editingId) {
        // Editar usuario existente
        const payload = {
          full_name: fullName,
          email: email,
          role: role,
          is_active: isActive
        };
        if (password.trim()) {
          payload.password = password;
        }
        await api.put(`/users/${editingId}`, payload);
        setSuccess("Usuario actualizado correctamente.");
      } else {
        // Crear nuevo usuario
        await api.post("/users", {
          username: username.trim(),
          full_name: fullName.trim(),
          email: email.trim(),
          password: password,
          role: role,
          is_active: isActive
        });
        setSuccess("Usuario registrado correctamente.");
      }

      resetForm();
      loadUsers();
    } catch (err) {
      const message = err.response?.data?.detail || "No se pudo guardar el usuario.";
      setError(typeof message === "string" ? message : "Revise los datos ingresados.");
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Gestión de Usuarios</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Formulario de creación/edición (visible solo para administradores) */}
      {isAdmin ? (
        <div className="card">
          <h2>{editingId ? "Editar Usuario" : "Registrar Nuevo Usuario"}</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Usuario (username)</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={editingId !== null}
                  required
                  minLength={3}
                  placeholder="Ej: jperez"
                />
              </div>

              <div className="form-group">
                <label>Nombre completo</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  minLength={3}
                  placeholder="Ej: Juan Pérez"
                />
              </div>

              <div className="form-group">
                <label>Correo electrónico</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="Ej: jperez@sae.gob.ec"
                />
              </div>

              <div className="form-group">
                <label>
                  Contraseña {editingId ? "(dejar vacío para no cambiar)" : ""}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required={editingId === null}
                  minLength={4}
                  placeholder="Mínimo 4 caracteres"
                />
              </div>

              <div className="form-group">
                <label>Rol</label>
                <select value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="member">Miembro (member)</option>
                  <option value="admin">Administrador (admin)</option>
                </select>
              </div>

              <div className="form-group">
                <label>Estado</label>
                <select
                  value={isActive ? "true" : "false"}
                  onChange={(e) => setIsActive(e.target.value === "true")}
                >
                  <option value="true">Activo</option>
                  <option value="false">Inactivo</option>
                </select>
              </div>
            </div>

            <div className="actions-row">
              <button type="submit" className="btn btn-primary">
                {editingId ? "Guardar cambios" : "Registrar usuario"}
              </button>
              {editingId && (
                <button type="button" className="btn btn-secondary" onClick={resetForm}>
                  Cancelar edición
                </button>
              )}
            </div>
          </form>
        </div>
      ) : (
        <div className="alert alert-error">
          Solo los usuarios con rol <strong>admin</strong> pueden registrar o editar usuarios.
        </div>
      )}

      {/* Tabla con búsqueda */}
      <div className="card">
        <h2>Listado de Usuarios</h2>

        <div className="filters-bar">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por usuario, nombre o correo..."
          />
          <button className="btn btn-primary" onClick={() => loadUsers(search)}>
            Buscar
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => {
              setSearch("");
              loadUsers("");
            }}
          >
            Limpiar
          </button>
        </div>

        {loading ? (
          <p>Cargando usuarios...</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Usuario</th>
                  <th>Nombre Completo</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  {isAdmin && <th>Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.id}</td>
                    <td>{u.username}</td>
                    <td>{u.full_name}</td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`badge ${u.role === "admin" ? "badge-admin" : "badge-pendiente"}`}>
                        {u.role}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${u.is_active ? "badge-activo" : "badge-inactivo"}`}>
                        {u.is_active ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    {isAdmin && (
                      <td>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleEditClick(u)}
                        >
                          Editar
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={isAdmin ? 7 : 6}>No se encontraron usuarios.</td>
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

export default UsersPage;
