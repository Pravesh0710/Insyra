import { useState } from "react";
import "./App.css";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/+$/, "");

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function App() {
  const [file, setFile] = useState(null);
  const [filename, setFilename] = useState("");
  const [status, setStatus] = useState({ type: "", text: "" });
  const [loadingAction, setLoadingAction] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const [profile, setProfile] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [colSearch, setColSearch] = useState("");
  const [cleanResult, setCleanResult] = useState(null);

  const selectFile = (selected) => {
    if (!selected) return;
    setFile(selected);
    setStatus({ type: "info", text: `Selected "${selected.name}" (${formatBytes(selected.size)}). Click Upload to begin.` });
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) selectFile(dropped);
  };

  const handleUpload = async () => {
    if (!file) {
      setStatus({ type: "error", text: "Please select a CSV or Excel file first." });
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setLoadingAction("upload");
    setStatus({ type: "info", text: "Uploading dataset..." });

    try {
      const res = await fetch(`${API_URL}/upload`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (res.ok) {
        setFilename(data.filename);
        setProfile(null);
        setCleanResult(null);
        setActiveTab("overview");
        setStatus({ type: "success", text: `Uploaded "${data.filename}". You can now profile or clean your dataset.` });
      } else {
        setStatus({ type: "error", text: data.detail || data.error || "Upload failed." });
      }
    } catch {
      setStatus({ type: "error", text: `Could not reach the Insyra API server at ${API_URL}.` });
    } finally {
      setLoadingAction("");
    }
  };

  const handleProfile = async () => {
    if (!filename) return;
    setLoadingAction("profile");
    setStatus({ type: "info", text: "Profiling dataset..." });

    try {
      const res = await fetch(`${API_URL}/profile/${encodeURIComponent(filename)}`);
      const data = await res.json();

      if (!res.ok || data.error) {
        setStatus({ type: "error", text: data.error || data.detail || "Profiling failed." });
      } else {
        setProfile(data);
        setActiveTab("overview");
        setStatus({ type: "success", text: "Profile report is ready." });
      }
    } catch {
      setStatus({ type: "error", text: "Failed to fetch profile report from the server." });
    } finally {
      setLoadingAction("");
    }
  };

  
const handleClean = async () => {
  if (!filename) return;

  setLoadingAction("clean");
  setStatus({ type: "info", text: "Cleaning dataset..." });

  try {
    const res = await fetch(
      `${API_URL}/clean/${encodeURIComponent(filename)}`,
      { method: "POST" }
    );

    const responseText = await res.text();

    let data;

    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error(
        `Server returned invalid response (${res.status}): ${responseText.slice(0, 300)}`
      );
    }

    if (!res.ok || data.error) {
      throw new Error(
        data.detail || data.error || "Cleaning failed."
      );
    }

    setCleanResult(data);

    setStatus({
      type: "success",
      text: "Dataset cleaned successfully!"
    });

  } catch (error) {
    console.error("Cleaning error:", error);

    const message =
      error?.message === "Failed to fetch"
        ? `Could not reach ${API_URL}/clean or the server returned an error without CORS headers.`
        : error?.message || "Cleaning failed.";

    setStatus({
      type: "error",
      text: message
    });

  } finally {
    setLoadingAction("");
  }
};


  const isBusy = Boolean(loadingAction);
  const missingEntries = Object.entries(profile?.missing_values?.by_column || {}).filter(([col]) =>
    col.toLowerCase().includes(colSearch.toLowerCase())
  );
  const numEntries = Object.entries(profile?.numerical_summary || {});
  const catEntries = Object.entries(profile?.categorical_summary || {});
  const correlations = profile?.correlations?.high_correlations || [];
  const warnings = profile?.quality_warnings || [];
  const cleanStats = cleanResult?.result || cleanResult;

  return (
    <div className="container">
      <header className="header">
        <div className="brand-group">
          <div className="brand">
            <span className="brand-dot" />
            <h1>Insyra</h1>
          </div>
          <p className="tagline">Turn messy data into meaningful insight</p>
          <p className="subtitle">Upload your CSV or Excel file to profile, analyze, and clean your data effortlessly.</p>
        </div>

        <div className="file-badge">
          <span className={`badge-dot ${filename ? "active" : ""}`} />
          Dataset: <strong>{filename || "None"}</strong>
        </div>
      </header>

      <div className="stepper">
        <div className={`step-pill ${filename ? "done" : "active"}`}>1. Upload Dataset</div>
        <div className="step-divider" />
        <div className={`step-pill ${profile ? "done" : filename ? "active" : ""}`}>2. Analyze Dataset</div>
        <div className="step-divider" />
        <div className={`step-pill ${cleanResult ? "done" : filename ? "active" : ""}`}>3. Clean & Export</div>
      </div>

      <div className="card">
        <div
          className={`dropzone ${isDragging ? "dragging" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          <input
            className="dropzone-input"
            type="file"
            accept=".csv,.xls,.xlsx"
            onChange={(e) => selectFile(e.target.files?.[0])}
          />
          <div className="dropzone-title">Drag and drop your dataset here, or click to browse</div>
          <div className="dropzone-hint">Supports .csv, .xls, and .xlsx files</div>
          {file && (
            <div className="selected-file-chip">
              {file.name} ({formatBytes(file.size)})
            </div>
          )}
        </div>

        <div className="action-row">
          <button onClick={handleUpload} disabled={isBusy || !file}>
            {loadingAction === "upload" ? "Uploading..." : "Upload Dataset"}
          </button>

          {filename && (
            <>
              <button className="btn-secondary" onClick={handleProfile} disabled={isBusy}>
                {loadingAction === "profile" ? "Analyzing..." : "Analyze Data"}
              </button>
              <button className="btn-success" onClick={handleClean} disabled={isBusy}>
                {loadingAction === "clean" ? "Cleaning..." : "Clean Data"}
              </button>
            </>
          )}
        </div>

        {status.text && (
          <div className={`status-bar ${status.type}`}>
            <strong>Status:</strong> {status.text}
          </div>
        )}
      </div>

      {profile?.overview && (
        <>
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-label">Total Rows</div>
              <div className="metric-value">{profile.overview.total_rows?.toLocaleString()}</div>
              <div className="metric-sub">Memory: {formatBytes(profile.overview.memory_usage_bytes)}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Total Columns</div>
              <div className="metric-value">{profile.overview.total_columns}</div>
              <div className="metric-sub">
                {profile.column_types?.numeric_columns?.length ?? 0} numeric ·{" "}
                {profile.column_types?.categorical_columns?.length ?? 0} categorical
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Duplicate Rows</div>
              <div className="metric-value">{profile.overview.duplicate_rows?.toLocaleString()}</div>
              <div className="metric-sub">{profile.overview.duplicate_percentage}% of dataset</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Missing Cells</div>
              <div className="metric-value">
                {(profile.missing_values?.total_missing_cells ?? 0).toLocaleString()}
              </div>
              <div className="metric-sub">
                {profile.missing_values?.overall_missing_percentage ?? 0}% overall missing
              </div>
            </div>
          </div>

          <div className="card">
            <div className="tabs-bar">
              <button
                className={`tab-btn ${activeTab === "overview" ? "active" : ""}`}
                onClick={() => setActiveTab("overview")}
              >
                Overview & Warnings ({warnings.length})
              </button>
              <button
                className={`tab-btn ${activeTab === "missing" ? "active" : ""}`}
                onClick={() => setActiveTab("missing")}
              >
                Missing Values
              </button>
              <button
                className={`tab-btn ${activeTab === "numerical" ? "active" : ""}`}
                onClick={() => setActiveTab("numerical")}
              >
                Numerical ({numEntries.length})
              </button>
              <button
                className={`tab-btn ${activeTab === "categorical" ? "active" : ""}`}
                onClick={() => setActiveTab("categorical")}
              >
                Categorical ({catEntries.length})
              </button>
              <button
                className={`tab-btn ${activeTab === "correlations" ? "active" : ""}`}
                onClick={() => setActiveTab("correlations")}
              >
                Correlations ({correlations.length})
              </button>
            </div>

            {activeTab === "overview" && (
              <div>
                <h3 className="section-title">Quality Warnings</h3>
                {warnings.length === 0 ? (
                  <div className="empty-state">No critical data quality issues detected.</div>
                ) : (
                  <div className="warning-list" style={{ marginBottom: "22px" }}>
                    {warnings.map((w, i) => (
                      <div key={i} className="warning-item">
                        <span className={`severity-badge severity-${w.severity || "low"}`}>
                          {w.severity || "info"}
                        </span>
                        <div>
                          <strong>{w.type}:</strong> {w.message}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <h3 className="section-title">Column Types</h3>
                <div className="type-groups">
                  {[
                    { label: "Numeric", cols: profile.column_types?.numeric_columns || [] },
                    { label: "Categorical", cols: profile.column_types?.categorical_columns || [] },
                    { label: "Boolean", cols: profile.column_types?.boolean_columns || [] },
                    { label: "Datetime", cols: profile.column_types?.datetime_columns || [] },
                  ].map((group) => (
                    <div key={group.label} className="type-box">
                      <div className="type-box-title">
                        {group.label} ({group.cols.length})
                      </div>
                      {group.cols.length === 0 ? (
                        <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>None</span>
                      ) : (
                        <div className="chip-list">
                          {group.cols.map((col) => (
                            <span key={col} className="col-chip">
                              {col}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "missing" && (
              <div>
                <div className="table-controls">
                  <h3 className="section-title" style={{ margin: 0 }}>
                    Missing Values by Column
                  </h3>
                  <input
                    className="search-input"
                    type="text"
                    placeholder="Filter columns..."
                    value={colSearch}
                    onChange={(e) => setColSearch(e.target.value)}
                  />
                </div>
                <div className="table-wrap">
                  <table className="profile-table">
                    <thead>
                      <tr>
                        <th>Column</th>
                        <th>Type</th>
                        <th>Missing Count</th>
                        <th>Missing %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {missingEntries.map(([col, info]) => {
                        const pct = info.missing_percentage ?? 0;
                        const pctClass = pct === 0 ? "pct-ok" : pct > 40 ? "pct-danger" : "pct-warn";
                        return (
                          <tr key={col}>
                            <td>{col}</td>
                            <td style={{ color: "var(--text-secondary)" }}>
                              {profile.column_types?.all_dtypes?.[col] || "—"}
                            </td>
                            <td>{info.missing_count}</td>
                            <td>
                              <div className="progress-cell">
                                <div className="progress-track">
                                  <div
                                    className="progress-fill"
                                    style={{
                                      width: `${Math.min(pct, 100)}%`,
                                      background:
                                        pct === 0
                                          ? "var(--success)"
                                          : pct > 40
                                            ? "var(--danger)"
                                            : "var(--warning)",
                                    }}
                                  />
                                </div>
                                <span className={pctClass}>{pct}%</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === "numerical" && (
              <div>
                <h3 className="section-title">Numerical Column Statistics</h3>
                {numEntries.length === 0 ? (
                  <div className="empty-state">No numerical columns found in this dataset.</div>
                ) : (
                  <div className="table-wrap">
                    <table className="profile-table">
                      <thead>
                        <tr>
                          <th>Column</th>
                          <th>Count</th>
                          <th>Mean</th>
                          <th>Median</th>
                          <th>Std Dev</th>
                          <th>Min</th>
                          <th>Max</th>
                          <th>Skewness</th>
                          <th>Outliers</th>
                        </tr>
                      </thead>
                      <tbody>
                        {numEntries.map(([col, s]) => (
                          <tr key={col}>
                            <td><strong>{col}</strong></td>
                            <td>{s.count?.toLocaleString()}</td>
                            <td>{s.mean}</td>
                            <td>{s.median}</td>
                            <td>{s.std}</td>
                            <td>{s.min}</td>
                            <td>{s.max}</td>
                            <td>{s.skewness}</td>
                            <td className={s.outlier_percentage > 5 ? "pct-warn" : "pct-ok"}>
                              {s.outlier_count} ({s.outlier_percentage}%)
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === "categorical" && (
              <div>
                <h3 className="section-title">Categorical Column Breakdown</h3>
                {catEntries.length === 0 ? (
                  <div className="empty-state">No categorical columns found in this dataset.</div>
                ) : (
                  <div className="cat-grid">
                    {catEntries.map(([col, info]) => (
                      <div key={col} className="cat-card">
                        <div className="cat-card-header">
                          <span className="cat-name">{col}</span>
                          <span className="cat-distinct">{info.distinct_count} unique</span>
                        </div>
                        {(info.top_categories || []).map((item, idx) => (
                          <div key={idx} className="cat-bar-row">
                            <div className="cat-bar-label">
                              <span className="cat-bar-val" title={item.value}>
                                {item.value}
                              </span>
                              <span className="cat-bar-meta">
                                {item.count} ({item.percentage}%)
                              </span>
                            </div>
                            <div className="progress-track">
                              <div
                                className="progress-fill"
                                style={{ width: `${Math.min(item.percentage, 100)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "correlations" && (
              <div>
                <h3 className="section-title">High Numeric Correlations (|r| ≥ 0.7)</h3>
                {correlations.length === 0 ? (
                  <div className="empty-state">No strong correlations detected between numerical columns.</div>
                ) : (
                  <div className="table-wrap">
                    <table className="profile-table">
                      <thead>
                        <tr>
                          <th>Column 1</th>
                          <th>Column 2</th>
                          <th>Correlation (r)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {correlations.map((c, idx) => (
                          <tr key={idx}>
                            <td>{c.column_1}</td>
                            <td>{c.column_2}</td>
                            <td className={Math.abs(c.correlation) >= 0.85 ? "pct-warn" : "pct-ok"}>
                              {c.correlation}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {cleanStats && (
        <div className="card clean-card">
          <h3 className="section-title" style={{ color: "var(--success)" }}>
            {cleanResult.message || "Cleaning Complete"}
          </h3>
          <div className="metrics-grid" style={{ marginBottom: 0 }}>
            <div className="metric-card">
              <div className="metric-label">Rows Before → After</div>
              <div className="metric-value">
                {cleanStats.rows_before?.toLocaleString()} → {cleanStats.rows_after?.toLocaleString()}
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Rows Removed</div>
              <div className="metric-value">{cleanStats.rows_removed?.toLocaleString()}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Columns Before → After</div>
              <div className="metric-value">
                {cleanStats.columns_before} → {cleanStats.columns_after}
              </div>
            </div>
          </div>
          {cleanStats.cleaned_file && (
            <div className="clean-path">
              Saved cleaned dataset to: <code>{cleanStats.cleaned_file}</code>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
