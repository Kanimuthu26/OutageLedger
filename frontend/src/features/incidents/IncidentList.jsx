import SeverityBadge from "../../components/SeverityBadge.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";

const statuses = ["Investigating", "Identified", "Monitoring", "Resolved"];
const severities = ["SEV-1", "SEV-2", "SEV-3", "SEV-4"];

function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function IncidentList({
  incidents,
  filters,
  onFiltersChange,
  onSelect,
  loading,
  count,
  title,
}) {
  function updateFilter(event) {
    onFiltersChange({ ...filters, [event.target.name]: event.target.value });
  }

  return (
    <section className="panel incident-panel">
      <div className="panel-heading">
        <div>
          <h2>{title}</h2>
          <p>{count} {count === 1 ? "incident" : "incidents"} matching filters</p>
        </div>
        <button className="text-button" onClick={() => onFiltersChange({ search: "", status: "", severity: "" })}>
          Clear filters
        </button>
      </div>
      <div className="filter-bar">
        <label className="search-field">
          <span aria-hidden="true">⌕</span>
          <input name="search" value={filters.search} onChange={updateFilter} placeholder="Search title or description" aria-label="Search incidents" />
        </label>
        <select name="status" value={filters.status} onChange={updateFilter} aria-label="Filter by status">
          <option value="">All statuses</option>
          {statuses.map((status) => <option key={status}>{status}</option>)}
        </select>
        <select name="severity" value={filters.severity} onChange={updateFilter} aria-label="Filter by severity">
          <option value="">All severities</option>
          {severities.map((severity) => <option key={severity}>{severity}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="state-box" role="status"><span className="spinner" /> Loading incidents…</div>
      ) : incidents.length === 0 ? (
        <div className="state-box empty-state">
          <div className="empty-mark">—</div>
          <strong>No incidents found</strong>
          <span>Adjust your filters or create a new incident.</span>
        </div>
      ) : (
        <>
          <div className="incident-table-wrap">
            <table className="incident-table">
              <thead>
                <tr>
                  <th>Incident</th>
                  <th>Service</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Started</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map((incident) => (
                  <tr key={incident._id} onClick={() => onSelect(incident._id)} tabIndex="0" onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") onSelect(incident._id);
                  }}>
                    <td>
                      <button className="incident-title-link">{incident.title}</button>
                      <span className="incident-description">{incident.description}</span>
                    </td>
                    <td>{incident.service}</td>
                    <td><SeverityBadge severity={incident.severity} /></td>
                    <td><StatusBadge status={incident.status} /></td>
                    <td className="date-cell">{formatDate(incident.startedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mobile-incident-list">
            {incidents.map((incident) => (
              <button className="mobile-incident-card" key={incident._id} onClick={() => onSelect(incident._id)}>
                <span className="mobile-card-top"><SeverityBadge severity={incident.severity} /><StatusBadge status={incident.status} /></span>
                <strong>{incident.title}</strong>
                <span className="incident-description">{incident.description}</span>
                <span className="mobile-card-meta">{incident.service} · {formatDate(incident.startedAt)}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
