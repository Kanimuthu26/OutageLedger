import { useState } from "react";
import SeverityBadge from "../../components/SeverityBadge.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";

const nextStatus = {
  Investigating: "Identified",
  Identified: "Monitoring",
  Monitoring: "Resolved",
};

function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function IncidentDetail({
  incident,
  saving,
  onBack,
  onEdit,
  onSave,
  onActionItemsUpdate,
  onTransition,
}) {
  const [summary, setSummary] = useState(incident.rca?.summary || "");
  const [rootCause, setRootCause] = useState(incident.rca?.rootCause || "");
  const [actionItems, setActionItems] = useState(
    (incident.rca?.actionItems || []).map((item) => ({ ...item })),
  );
  const [task, setTask] = useState("");
  const [owner, setOwner] = useState("");
  const [savingRca, setSavingRca] = useState(false);
  const [localError, setLocalError] = useState("");
  const [localNotice, setLocalNotice] = useState("");
  const next = nextStatus[incident.status];

  async function saveRca() {
    if (saving || savingRca) return false;
    setLocalError("");
    setLocalNotice("");
    setSavingRca(true);
    try {
      const saved = await onSave({
        rca: {
          summary: summary.trim(),
          rootCause: rootCause.trim(),
          actionItems,
        },
      });
      if (!saved) return false;
      setLocalNotice("RCA and action items saved.");
      return true;
    } catch {
      return false;
    } finally {
      setSavingRca(false);
    }
  }

  async function resolve() {
    if (saving || savingRca) return;
    if (!summary.trim() || !rootCause.trim()) {
      setLocalError("Enter both a non-empty RCA summary and root cause before resolving.");
      return;
    }
    setLocalError("");
    setSavingRca(true);
    try {
      const saved = await onSave({
        rca: {
          summary: summary.trim(),
          rootCause: rootCause.trim(),
          actionItems,
        },
      });
      if (!saved) return;
      await onTransition("Resolved");
    } finally {
      setSavingRca(false);
    }
  }

  function addAction(event) {
    event.preventDefault();
    if (saving || savingRca) return;
    if (!task.trim() || !owner.trim()) {
      setLocalError("Enter both an action description and an owner.");
      return;
    }
    setActionItems([...actionItems, { task: task.trim(), owner: owner.trim(), isCompleted: false }]);
    setTask("");
    setOwner("");
    setLocalError("");
  }

  async function toggleAction(index) {
    if (saving || savingRca) return;
    const previousActions = actionItems;
    const updatedActions = actionItems.map((item, itemIndex) =>
      itemIndex === index ? { ...item, isCompleted: !item.isCompleted } : item,
    );
    setActionItems(updatedActions);
    setLocalError("");
    setLocalNotice("");
    setSavingRca(true);
    try {
      const saved = await onActionItemsUpdate(updatedActions, {
        summary,
        rootCause,
      });
      if (!saved) {
        setActionItems(previousActions);
      }
    } catch {
      setActionItems(previousActions);
    } finally {
      setSavingRca(false);
    }
  }

  return (
    <div className="detail-view">
      <button className="back-link" onClick={onBack}>← Back to incidents</button>
      <section className="panel detail-hero">
        <div className="detail-title-row">
          <div>
            <div className="badge-row"><SeverityBadge severity={incident.severity} /><StatusBadge status={incident.status} /></div>
            <h2>{incident.title}</h2>
            <p className="detail-description">{incident.description}</p>
          </div>
          <button className="button button-secondary" onClick={onEdit} disabled={saving}>Edit incident</button>
        </div>
        <div className="detail-facts">
          <div><span>Service</span><strong>{incident.service}</strong></div>
          <div><span>Started</span><strong>{formatDate(incident.startedAt)}</strong></div>
          <div><span>Resolved</span><strong>{formatDate(incident.resolvedAt)}</strong></div>
          <div><span>MTTR</span><strong>{incident.mttrMinutes == null ? "—" : `${incident.mttrMinutes} min`}</strong></div>
        </div>
        {next && (
          <div className="transition-bar">
            <div>
              <strong>Next lifecycle step</strong>
              <span>{incident.status} → {next}</span>
            </div>
            {next === "Resolved" ? (
              <button className="button button-primary" disabled={saving || savingRca} onClick={resolve}>
                {saving || savingRca ? "Saving…" : "Save RCA and resolve"}
              </button>
            ) : (
              <button className="button button-primary" disabled={saving} onClick={() => onTransition(next)}>
                {saving ? "Updating…" : `Move to ${next}`}
              </button>
            )}
          </div>
        )}
      </section>

      {(localError || localNotice) && (
        <div className={`alert ${localError ? "alert-error" : "alert-success"}`} role={localError ? "alert" : "status"}>
          {localError || localNotice}
        </div>
      )}

      <section className="panel rca-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow blue-text">POST-INCIDENT REVIEW</p>
            <h2>Root cause analysis</h2>
            <p>Document what happened and track follow-up actions.</p>
          </div>
          <button className="button button-secondary" onClick={saveRca} disabled={saving || savingRca}>
            {savingRca ? "Saving…" : "Save RCA"}
          </button>
        </div>
        <div className="rca-fields">
          <label>
            Summary
            <textarea value={summary} onChange={(event) => setSummary(event.target.value)} rows="3" maxLength="5000" disabled={saving || savingRca} placeholder="Summarize the incident and its impact." />
          </label>
          <label>
            Root cause
            <textarea value={rootCause} onChange={(event) => setRootCause(event.target.value)} rows="3" maxLength="5000" disabled={saving || savingRca} placeholder="Describe the underlying technical cause." />
          </label>
        </div>

        <div className="action-heading">
          <div>
            <h3>Corrective and preventive actions</h3>
            <p>{actionItems.filter((item) => item.isCompleted).length} of {actionItems.length} completed</p>
          </div>
        </div>
        {actionItems.length === 0 ? (
          <p className="muted-note">No action items recorded yet.</p>
        ) : (
          <ul className="action-list">
            {actionItems.map((item, index) => (
              <li key={`${item.task}-${index}`} className={item.isCompleted ? "completed" : ""}>
                <div className="action-edit-row">
                  <label className="action-check">
                    <input type="checkbox" checked={Boolean(item.isCompleted)} disabled={saving || savingRca} onChange={() => toggleAction(index)} />
                    <span className="custom-check" />
                  </label>
                  <div className="action-edit-fields">
                    <label>
                      Action description
                      <input
                        value={item.task}
                        maxLength="500"
                        required
                        disabled={saving || savingRca}
                        onChange={(event) => setActionItems(actionItems.map((action, actionIndex) =>
                          actionIndex === index ? { ...action, task: event.target.value } : action,
                        ))}
                      />
                    </label>
                    <label>
                      Owner
                      <input
                        value={item.owner}
                        maxLength="120"
                        required
                        disabled={saving || savingRca}
                        onChange={(event) => setActionItems(actionItems.map((action, actionIndex) =>
                          actionIndex === index ? { ...action, owner: event.target.value } : action,
                        ))}
                      />
                    </label>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <form className="action-add-form" onSubmit={addAction}>
          <label>
            Action description
            <input value={task} onChange={(event) => setTask(event.target.value)} maxLength="500" placeholder="e.g. Add saturation alert for connection pool" />
          </label>
          <label>
            Owner
            <input value={owner} onChange={(event) => setOwner(event.target.value)} maxLength="120" placeholder="Team or name" />
          </label>
          <button type="submit" className="button button-secondary" disabled={saving || savingRca}>Add action</button>
        </form>
      </section>
    </div>
  );
}
