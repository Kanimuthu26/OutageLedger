export default function SeverityBadge({ severity }) {
  return (
    <span className={`severity-badge ${severity?.toLowerCase() || ""}`}>
      <span className="severity-dot" />
      {severity || "Unassigned"}
    </span>
  );
}
