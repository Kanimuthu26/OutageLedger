import { useEffect, useState } from "react";
import { getHealth } from "./api/client.js";

export default function App() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getHealth()
      .then(setHealth)
      .catch((requestError) => setError(requestError.message));
  }, []);

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-10 text-slate-100">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center gap-3 border-b border-slate-800 pb-6">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-cyan-400/10 font-bold text-cyan-300">
            O
          </div>
          <div>
            <p className="text-sm font-semibold tracking-wide">OUTAGELEDGER</p>
            <p className="text-xs text-slate-400">Incident operations</p>
          </div>
        </header>

        <section className="mt-12 max-w-2xl">
          <p className="text-sm font-medium text-cyan-300">PLATFORM FOUNDATION</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Operational health, clearly reported.
          </h1>
          <p className="mt-4 leading-7 text-slate-400">
            This initial stage verifies the live API and database connection.
            Incident workflows will be added in later implementation stages.
          </p>
        </section>

        <section
          aria-live="polite"
          className="mt-10 rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-xl shadow-black/20"
        >
          <h2 className="text-lg font-semibold">Service health</h2>
          {error ? (
            <p className="mt-4 text-sm text-rose-300">API unreachable: {error}</p>
          ) : !health ? (
            <p className="mt-4 text-sm text-slate-400">Checking API status…</p>
          ) : (
            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg bg-slate-950 p-4">
                <dt className="text-sm text-slate-400">Application</dt>
                <dd className="mt-2 font-medium text-emerald-300">
                  {health.application}
                </dd>
              </div>
              <div className="rounded-lg bg-slate-950 p-4">
                <dt className="text-sm text-slate-400">MongoDB</dt>
                <dd
                  className={`mt-2 font-medium ${
                    health.database === "connected"
                      ? "text-emerald-300"
                      : "text-amber-300"
                  }`}
                >
                  {health.database}
                </dd>
              </div>
            </dl>
          )}
        </section>
      </div>
    </main>
  );
}
