// Menú lateral y estructura general para las páginas autenticadas
import { NavLink, useNavigate } from "react-router-dom";

function Layout({ children }) {
  const navigate = useNavigate();

  // Leer el usuario guardado al iniciar sesión
  const savedUser = localStorage.getItem("user");
  const user = savedUser ? JSON.parse(savedUser) : null;

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-title">
          SAE Proyectos
          <span className="sidebar-subtitle">Gestión de Proyectos y Tareas</span>
        </div>

        <nav className="nav-links">
          <NavLink to="/" end className="nav-link">
            Dashboard
          </NavLink>
          <NavLink to="/projects" className="nav-link">
            Proyectos e Integrantes
          </NavLink>
          <NavLink to="/tasks" className="nav-link">
            Tareas y Seguimiento
          </NavLink>
          <NavLink to="/users" className="nav-link">
            Usuarios
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          {user && (
            <div className="user-info">
              <strong>{user.full_name}</strong>
              <span>
                @{user.username} ({user.role})
              </span>
            </div>
          )}
          <button className="btn btn-danger btn-sm" onClick={handleLogout} style={{ width: "100%", justifyContent: "center" }}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="main-content">{children}</main>
    </div>
  );
}

export default Layout;
