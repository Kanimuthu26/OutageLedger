import { useCallback, useEffect, useRef, useState } from "react";
import MetricCard from "./components/MetricCard.jsx";
import IncidentDetail from "./features/incidents/IncidentDetail.jsx";
import IncidentForm from "./features/incidents/IncidentForm.jsx";
import IncidentList from "./features/incidents/IncidentList.jsx";
import {
  createIncident,
  getHealth,
  getIncident,
  getIncidents,
  getMetrics,
  transitionIncident,
  updateIncident,
} from "./api/client.js";

const initialFilters = { search: "", status: "", severity: "" };

export default function App() {
  const [page, setPage] = useState("Dashboard");
  const [health, setHealth] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [filters, setFilters] = useState(initialFilters);
  const [loadingIncidents, setLoadingIncidents] = useState(true);
  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const dashboardRequestId = useRef(0);

  const refreshDashboard = useCallback(async (filterValues = filters, showLoading = false) => {
    const requestId = ++dashboardRequestId.current;
    if (showLoading) {
      setLoadingIncidents(true);
      setLoadingMetrics(true);
    }

    try {
      const [nextIncidents, nextMetrics] = await Promise.all([
        getIncidents(filterValues),
        getMetrics(),
      ]);
      if (requestId !== dashboardRequestId.current) return false;
      setIncidents(nextIncidents);
      setMetrics(nextMetrics);
      setError("");
      return true;
    } catch (requestError) {
      if (requestId === dashboardRequestId.current) setError(requestError.message);
      return false;
    } finally {
      if (requestId === dashboardRequestId.current) {
        setLoadingIncidents(false);
        setLoadingMetrics(false);
      }
    }
  }, [filters]);

  useEffect(() => {
    refreshDashboard(filters, true);
  }, [filters, refreshDashboard]);

  useEffect(() => {
    getHealth()
      .then(setHealth)
      .catch(() => setHealth({ application: "unavailable", database: "unavailable" }));
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setSelectedIncident(null);
      setDetailLoading(false);
      return undefined;
    }
    let active = true;
    setSelectedIncident(null);
    setDetailLoading(true);
    getIncident(selectedId)
      .then((incident) => {
        if (active) {
          setSelectedIncident(incident);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  async function handleCreate(data) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const incident = await createIncident(data);
      setCreating(false);
      setSelectedId(incident._id);
      setPage("Incidents");
      setNotice("Incident created.");
      await refreshDashboard();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdate(data) {
    if (!selectedId || saving) return false;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await updateIncident(selectedId, data);
      const incident = await getIncident(selectedId);
      setSelectedIncident(incident);
      setEditing(false);
      setNotice("Incident details saved.");
      await refreshDashboard();
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function saveRca(updates) {
    if (!selectedId || saving) return false;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await updateIncident(selectedId, updates);
      const incident = await getIncident(selectedId);
      setSelectedIncident(incident);
      setNotice("Root cause analysis saved.");
      await refreshDashboard();
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function saveActionItems(actionItems, rcaDraft) {
    if (!selectedId || saving) return false;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await updateIncident(selectedId, {
        rca: {
          summary: rcaDraft.summary,
          rootCause: rcaDraft.rootCause,
          actionItems,
        },
      });
      const incident = await getIncident(selectedId);
      setSelectedIncident(incident);
      setNotice("Corrective actions saved.");
      await refreshDashboard();
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleTransition(status) {
    if (!selectedId || saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await transitionIncident(selectedId, status);
      const incident = await getIncident(selectedId);
      setSelectedIncident(incident);
      setNotice(`Incident moved to ${status}.`);
      await refreshDashboard();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function retrySelected() {
    if (!selectedId) return;
    setDetailLoading(true);
    setError("");
    try {
      const incident = await getIncident(selectedId);
      setSelectedIncident(incident);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setDetailLoading(false);
    }
  }

  function openIncident(id) {
    setSelectedId(id);
    setEditing(false);
    setCreating(false);
    setPage("Incidents");
    setError("");
    setNotice("");
  }

  function closeIncident() {
    setSelectedId(null);
    setSelectedIncident(null);
    setEditing(false);
    setError("");
    setNotice("");
  }

  const healthLabel = health?.database === "connected"
    ? "API connected"
    : health?.database === "unavailable"
      ? "API unavailable"
      : "Checking API";
  const showForm = creating || (selectedIncident && editing);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">O</div>
          <div>
            <strong>OutageLedger</strong>
            <span>Incident Operations</span>
          </div>
        </div>
        <p className="nav-label">WORKSPACE</p>
        <nav className="side-nav" aria-label="Main navigation">
          {["Dashboard", "Incidents"].map((item) => (
            <button
              key={item}
              className={`nav-item ${page === item ? "active" : ""}`}
              onClick={() => {
                setPage(item);
                closeIncident();
                setCreating(false);
              }}
            >
              <span className="nav-icon" aria-hidden="true">{item === "Dashboard" ? "▦" : "◷"}</span>
              {item}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span className={`health-dot ${health?.database === "connected" ? "online" : ""}`} />
          <span>{healthLabel}</span>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">ENGINEERING OPERATIONS</p>
            <h1>{selectedIncident ? "Incident details" : creating ? "Create incident" : page}</h1>
          </div>
          {!selectedId && !creating && (
            <button
              className="button button-primary"
              onClick={() => {
                setCreating(true);
                setError("");
                setNotice("");
              }}
            >
              <span aria-hidden="true">＋</span> New incident
            </button>
          )}
        </header>

        <main className="content">
          {error && (
            <div className="alert alert-error" role="alert">
              <span>{error}</span>
              <button
                className="alert-action"
                onClick={() => selectedId ? retrySelected() : refreshDashboard(filters, true)}
              >
                Retry
              </button>
            </div>
          )}
          {notice && <div className="alert alert-success" role="status">{notice}</div>}

          {showForm ? (
            <section className="panel form-panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow blue-text">{creating ? "INCIDENT INTAKE" : "UPDATE RECORD"}</p>
                  <h2>{creating ? "Create an incident" : "Edit incident"}</h2>
                  <p>{creating ? "Record impact and response details." : "Update incident details without changing its lifecycle."}</p>
                </div>
              </div>
              <IncidentForm
                key={creating ? "new-incident" : `edit-${selectedIncident._id}`}
                incident={creating ? null : selectedIncident}
                saving={saving}
                onCancel={() => {
                  setCreating(false);
                  setEditing(false);
                  setError("");
                }}
                onSubmit={creating ? handleCreate : handleUpdate}
              />
            </section>
          ) : selectedId ? (
            detailLoading ? (
              <section className="panel state-box" role="status"><span className="spinner" /> Loading incident details…</section>
            ) : selectedIncident ? (
              <IncidentDetail
                key={`${selectedIncident._id}-${selectedIncident.updatedAt || selectedIncident.startedAt}`}
                incident={selectedIncident}
                saving={saving}
                onBack={closeIncident}
                onEdit={() => {
                  setEditing(true);
                  setError("");
                  setNotice("");
                }}
                onSave={saveRca}
                onActionItemsUpdate={saveActionItems}
                onTransition={handleTransition}
              />
            ) : (
              <section className="panel state-box">
                Incident details could not be loaded.
                <button className="button button-secondary" onClick={retrySelected}>Retry</button>
              </section>
            )
          ) : (
            <>
              <section className="metric-grid" aria-label="Incident metrics">
                <MetricCard
                  label="Active incidents"
                  value={loadingMetrics ? "—" : metrics?.totalActiveIncidents ?? 0}
                  detail="Currently in progress"
                  tone="blue"
                />
                <MetricCard
                  label="Average MTTR"
                  value={loadingMetrics ? "—" : `${Number(metrics?.averageMTTR ?? 0).toFixed(1)} min`}
                  detail="Resolved incident average"
                  tone="green"
                />
                <MetricCard
                  label="Critical SEV-1 incidents"
                  value={loadingMetrics ? "—" : metrics?.criticalIncidents ?? 0}
                  detail="Across recorded incidents"
                  tone="amber"
                />
              </section>

              <IncidentList
                incidents={incidents}
                filters={filters}
                onFiltersChange={setFilters}
                onSelect={openIncident}
                loading={loadingIncidents}
                count={incidents.length}
                title={page === "Dashboard" ? "Incident overview" : "All incidents"}
              />
            </>
          )}
        </main>
      </div>
    </div>
  );
}
