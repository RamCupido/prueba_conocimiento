// Página de inicio de sesión con usuario y contraseña
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password.trim()) {
      setError("Debe ingresar su usuario y contraseña.");
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/auth/login", {
        username: username.trim(),
        password: password
      });

      // Guardar el token JWT y los datos del usuario en localStorage
      localStorage.setItem("token", response.data.access_token);
      localStorage.setItem("user", JSON.stringify(response.data.user));

      navigate("/");
    } catch (err) {
      const message = err.response?.data?.detail || "Error al iniciar sesión.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-box">
        <h1>Sistema de Proyectos SAE</h1>
        <p>Inicie sesión con su usuario y contraseña para continuar.</p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">Usuario</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ej: admin"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ingrese su contraseña"
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ width: "100%", justifyContent: "center", marginTop: "8px" }}
          >
            {loading ? "Ingresando..." : "Iniciar sesión"}
          </button>
        </form>

        <div className="login-hint">
          <strong>Usuarios de prueba iniciales:</strong>
          <br />
          Admin: <code>admin</code> / <code>admin123</code>
          <br />
          Miembro: <code>cmorales</code> / <code>sae12345</code>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
