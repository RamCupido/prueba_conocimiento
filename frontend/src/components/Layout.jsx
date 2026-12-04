// Menú lateral (escritorio) + barra superior con menú hamburguesa (móvil/tablet)
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

function Layout({ children }) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  // Leer el usuario guardado al iniciar sesión
  const savedUser = localStorage.getItem("user");
  const user = savedUser ? JSON.parse(savedUser) : null;

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <div className="app-layout">
      {/* Barra superior visible solo en móvil y tablet */}
      <header className="mobile-header">
        <span className="mobile-brand">SAE Proyectos</span>
        <button
          type="button"
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Abrir o cerrar menú"
        >
          {menuOpen ? "✕ Cerrar" : "☰ Menú"}
        </button>
      </header>

      {/* Fondo oscuro semitransparente cuando el menú móvil está abierto */}
      {menuOpen && <div className="sidebar-backdrop" onClick={closeMenu} />}

      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <div className="sidebar-title">
          SAE Proyectos
          <span className="sidebar-subtitle">Gestión de Proyectos y Tareas</span>
        </div>

        <nav className="nav-links">
          <NavLink to="/" end className="nav-link" onClick={closeMenu}>
            Dashboard
          </NavLink>
          <NavLink to="/projects" className="nav-link" onClick={closeMenu}>
            Proyectos e Integrantes
          </NavLink>
          <NavLink to="/tasks" className="nav-link" onClick={closeMenu}>
            Tareas y Seguimiento
          </NavLink>
          <NavLink to="/users" className="nav-link" onClick={closeMenu}>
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
          <button
            className="btn btn-danger btn-sm"
            onClick={handleLogout}
            style={{ width: "100%", justifyContent: "center" }}
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="main-content">{children}</main>
    </div>
  );
}

export default Layout;
