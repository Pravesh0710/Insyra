import { useState } from "react";
import "./App.css";

const API_URL = "http://localhost:8000";

function App() {
  const [file, setFile] = useState(null);
  const [filename, setFilename] = useState("");
  const [status, setStatus] = useState("");
  const [profile, setProfile] = useState(null);
  const [cleanResult, setCleanResult] = useState(null);

  const handleUpload = async () => {
    if (!file) {
      setStatus("Please select a file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setStatus("Uploading...");
    const res = await fetch(`${API_URL}/upload`, {
      method: "POST",
      body: formData,
    });
    const data = await res.json();

    if (res.ok) {
      setFilename(data.filename);
      setStatus(`Uploaded: ${data.filename}`);
      setProfile(null);
      setCleanResult(null);
    } else {
      setStatus(data.detail || "Upload failed");
    }
  };

  const handleProfile = async () => {
    if (!filename) return;
    setStatus("Profiling...");
    const res = await fetch(`${API_URL}/profile/${filename}`);
    const data = await res.json();
    setProfile(data);
    setStatus("Profile ready!");
  };

  const handleClean = async () => {
    if (!filename) return;
    setStatus("Cleaning...");
    const res = await fetch(`${API_URL}/clean/${filename}`, {
      method: "POST",
    });
    const data = await res.json();
    setCleanResult(data);
    setStatus("Cleaning complete!");
  };

  return (
    <div className="container">
      <header className="header">
        <div>
          <div className="brand">
            <span className="brand-dot" />
            <h1>Insyra</h1>
          </div>
          <p className="subtitle">Upload a CSV or Excel file to profile and clean your data.</p>
        </div>

        <div className="file-badge">
          Dataset: <strong>{filename || "None"}</strong>
        </div>
      </header>

      <div className="card">
        <div className="upload-row">
          <input
            className="file-input"
            type="file"
            accept=".csv,.xls,.xlsx"
            onChange={(e) => setFile(e.target.files[0])}
          />
          <button onClick={handleUpload}>Upload</button>
          {filename && (
            <>
              <button className="btn-secondary" onClick={handleProfile}>
                Profile Data
              </button>
              <button onClick={handleClean}>Clean Data</button>
            </>
          )}
        </div>

        {status && (
          <div className="status-bar">
            <strong>Status:</strong> {status}
          </div>
        )}
      </div>

      {profile && profile.overview && (
        <>
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-label">Total Rows</div>
              <div className="metric-value">{profile.overview.total_rows}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Total Columns</div>
              <div className="metric-value">{profile.overview.total_columns}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Duplicate Rows</div>
              <div className="metric-value">
                {profile.overview.duplicate_rows} ({profile.overview.duplicate_percentage}%)
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Missing Cells</div>
              <div className="metric-value">
                {profile.missing_values?.total_missing_cells ?? 0} (
                {profile.missing_values?.overall_missing_percentage ?? 0}%)
              </div>
            </div>
          </div>

          {profile.quality_warnings?.length > 0 && (
            <div className="card">
              <h3 className="section-title">Quality Warnings</h3>
              {profile.quality_warnings.map((w, i) => (
                <div key={i} className="warning-item">
                  <strong>{w.type}:</strong> {w.message}
                </div>
              ))}
            </div>
          )}

          <div className="card">
            <h3 className="section-title">Missing Values by Column</h3>
            <div className="table-wrap">
              <table className="profile-table">
                <thead>
                  <tr>
                    <th>Column</th>
                    <th>Missing Count</th>
                    <th>Missing %</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(profile.missing_values?.by_column || {}).map(([col, info]) => (
                    <tr key={col}>
                      <td>{col}</td>
                      <td>{info.missing_count}</td>
                      <td className={info.missing_count === 0 ? "pct-ok" : "pct-warn"}>
                        {info.missing_percentage}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {cleanResult && (
        <div className="card" style={{ borderLeft: "3px solid var(--green-primary)" }}>
          <h3 className="section-title" style={{ color: "var(--green-primary)" }}>
            {cleanResult.message || "Cleaning Complete"}
          </h3>
          <pre style={{ margin: 0, padding: "12px", overflowX: "auto", fontSize: "13px" }}>
            {JSON.stringify(cleanResult.result || cleanResult, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

export default App;
