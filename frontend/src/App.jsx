import { useCallback, useEffect, useMemo, useState } from "react";
import { PowerBIEmbed } from "powerbi-client-react";
import { models } from "powerbi-client";

const backendBaseUrl =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

export default function App() {
  const [embedConfig, setEmbedConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reportName, setReportName] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");

  const loadReport = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${backendBaseUrl}/api/powerbi/embed-info`);
      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.message || "Failed to load embed configuration");
      }

      const embedInfo = await response.json();

      setReportName(embedInfo.reportName || "Power BI Report");
      setEmbedConfig({
        type: "report",
        id: embedInfo.reportId,
        embedUrl: embedInfo.embedUrl,
        accessToken: embedInfo.accessToken,
        tokenType: models.TokenType.Embed,
        permissions: models.Permissions.Read,
        settings: {
          panes: {
            filters: { visible: false },
            pageNavigation: { visible: true }
          }
        }
      });
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      setError(err.message || "Unknown error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const statusLabel = useMemo(() => {
    if (loading) return "Loading";
    if (error) return "Error";
    return "Connected";
  }, [loading, error]);

  const statusClass = loading ? "status loading" : error ? "status error" : "status ok";

  return (
    <main className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">Power BI Embedded</p>
          <h1>React + Express Dashboard</h1>
          <p className="subtitle">
            Secure embedding with Service Principal and Embed Token.
          </p>
        </div>
        <span className={statusClass}>{statusLabel}</span>
      </header>

      <section className="panel">
        <div className="toolbar">
          <div>
            <p className="label">Report</p>
            <p className="value">{reportName || "Waiting for report..."}</p>
          </div>
          <div className="toolbar-actions">
            {lastUpdated && <p className="muted">Updated: {lastUpdated}</p>}
            <button className="refresh-btn" onClick={loadReport} disabled={loading}>
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>
        </div>

        {error && (
          <div className="error-box">
            <strong>Unable to load report</strong>
            <p>{error}</p>
          </div>
        )}

        {!error && embedConfig && (
          <PowerBIEmbed
            embedConfig={embedConfig}
            cssClassName="embed-container"
            eventHandlers={
              new Map([
                ["loaded", () => console.log("Power BI loaded")],
                ["rendered", () => console.log("Power BI rendered")],
                ["error", (event) => console.error(event?.detail)]
              ])
            }
          />
        )}
      </section>
    </main>
  );
}
