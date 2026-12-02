// Dashboard con indicadores generales y gráficos de avance
import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";
import api from "../api/axios";

const STATUS_COLORS = ["#6b7280", "#2563eb", "#d97706", "#16a34a"];

function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadStats() {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/dashboard/stats");
      setStats(response.data);
    } catch (err) {
      setError("No se pudieron cargar las estadísticas del dashboard.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) {
    return <p>Cargando indicadores...</p>;
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard de Avance</h1>
        <button className="btn btn-secondary" onClick={loadStats}>
          Actualizar datos
        </button>
      </div>

      {/* Tarjetas de indicadores */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total de Proyectos</div>
          <div className="stat-value">{stats.total_projects}</div>
          <small>
            Activos: {stats.active_projects} | Finalizados: {stats.finished_projects}
          </small>
        </div>

        <div className="stat-card green">
          <div className="stat-label">Total de Tareas</div>
          <div className="stat-value">{stats.total_tasks}</div>
          <small>Finalizadas: {stats.tasks_by_status["Finalizada"]}</small>
        </div>

        <div className="stat-card orange">
          <div className="stat-label">Avance Promedio Global</div>
          <div className="stat-value">{stats.overall_progress}%</div>
          <div className="progress-bar-bg">
            <div
              className="progress-bar-fill"
              style={{ width: `${stats.overall_progress}%` }}
            />
          </div>
        </div>

        <div className="stat-card purple">
          <div className="stat-label">Usuarios Registrados</div>
          <div className="stat-value">{stats.total_users}</div>
        </div>
      </div>

      {/* Gráficos */}
      <div className="charts-grid">
        <div className="card">
          <h2>Distribución de Tareas por Estado</h2>
          {stats.total_tasks === 0 ? (
            <p>Aún no existen tareas registradas.</p>
          ) : (
            <div style={{ width: "100%", height: 280 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={stats.status_chart}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label
                  >
                    {stats.status_chart.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={STATUS_COLORS[index % STATUS_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card">
          <h2>Porcentaje de Avance por Proyecto (%)</h2>
          {stats.projects_progress.length === 0 ? (
            <p>Aún no existen proyectos registrados.</p>
          ) : (
            <div style={{ width: "100%", height: 280 }}>
              <ResponsiveContainer>
                <BarChart data={stats.projects_progress}>
                  <XAxis dataKey="name" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="progress" name="Avance (%)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;
