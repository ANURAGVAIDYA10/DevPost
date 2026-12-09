
import React, { useMemo, useState } from "react";
import "../styles/incidentAnalytics.css";

const COLORS = [
  "#6258dc",
  "#3299d6",
  "#22a783",
  "#e6a044",
  "#e16f83",
  "#8c70c9",
  "#8291a8",
  "#b2a1e8",
];

const number = (value) => Number(value || 0).toLocaleString();

function formatDate(value, options = {}) {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    ...options,
  });
}

function formatHours(value) {
  if (value === null || value === undefined) return "—";
  if (value < 1) return `${Math.round(value * 60)}m`;
  if (value < 24) return `${number(value)}h`;

  return `${Math.floor(value / 24)}d ${Math.round(value % 24)}h`;
}

function DonutChart({ title, items, selected, onSelect, centerLabel }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);

  let accumulated = 0;

  const segments = items.map((item, index) => {
    const start = accumulated;
    const percentage = total ? (item.count / total) * 100 : 0;
    accumulated += percentage;

    return {
      ...item,
      color: COLORS[index % COLORS.length],
      start,
      end: accumulated,
      percentage,
    };
  });

  const gradient = segments.length
    ? `conic-gradient(${segments
        .map(
          (item) =>
            `${item.color} ${item.start}% ${item.end}%`
        )
        .join(", ")})`
    : "#edf0f6";

  return (
    <section className="oi-card oi-donut-card">
      <div className="oi-card-heading">
        <div>
          <span className="oi-section-kicker">BREAKDOWN</span>
          <h3>{title}</h3>
        </div>
        <span className="oi-card-meta">{items.length} categories</span>
      </div>

      {total === 0 ? (
        <div className="oi-empty">No data available</div>
      ) : (
        <div className="oi-donut-layout">
          <div
            className="oi-donut"
            style={{ background: gradient }}
            role="img"
            aria-label={`${title}, ${number(total)} total records`}
          >
            <div className="oi-donut-hole">
              <strong>{number(total)}</strong>
              <span>{centerLabel || "Total"}</span>
            </div>
          </div>

          <div className="oi-legend">
            {segments.map((item) => (
              <button
                type="button"
                key={item.name}
                className={`oi-legend-item ${
                  selected === item.name ? "selected" : ""
                }`}
                onClick={() =>
                  onSelect(
                    selected === item.name ? null : item.name
                  )
                }
                title={`Filter by ${item.name}`}
              >
                <span
                  className="oi-legend-dot"
                  style={{ background: item.color }}
                />
                <span className="oi-legend-name">{item.name}</span>
                <strong>{number(item.count)}</strong>
                <small>{Math.round(item.percentage)}%</small>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function TrendChart({ trends, days, setDays, onSelectDate, selectedDate }) {
  const visibleTrends = trends.slice(-days);
  const maxValue = Math.max(
    ...visibleTrends.map((item) => item.count || 0),
    1
  );

  const total = visibleTrends.reduce(
    (sum, item) => sum + (item.count || 0),
    0
  );

  return (
    <section className="oi-card oi-trend-card">
      <div className="oi-card-heading oi-trend-heading">
        <div>
          <span className="oi-section-kicker">ACTIVITY MONITOR</span>
          <h3>Work item activity</h3>
          <p>Daily Jira work items created across accessible projects</p>
        </div>

        <div className="oi-period-control" aria-label="Chart time range">
          {[7, 14, 30].map((value) => (
            <button
              type="button"
              key={value}
              className={days === value ? "active" : ""}
              onClick={() => {
                setDays(value);
                onSelectDate(null);
              }}
            >
              {value}D
            </button>
          ))}
        </div>
      </div>

      <div className="oi-trend-summary">
        <div>
          <strong>{number(total)}</strong>
          <span>Items in selected period</span>
        </div>
        <span className="oi-chart-badge">
          {days === 30 ? "Last 30 days" : `Last ${days} days`}
        </span>
      </div>

      {visibleTrends.length === 0 ? (
        <div className="oi-empty">No activity data available</div>
      ) : (
        <>
          <div className="oi-bar-chart">
            {visibleTrends.map((item) => {
              const height = item.count
                ? Math.max((item.count / maxValue) * 100, 4)
                : 0;

              return (
                <button
                  type="button"
                  key={item.date}
                  className={`oi-bar-column ${
                    selectedDate === item.date ? "selected" : ""
                  }`}
                  onClick={() =>
                    onSelectDate(
                      selectedDate === item.date ? null : item.date
                    )
                  }
                  title={`${formatDate(item.date)}: ${item.count} items`}
                  aria-label={`${formatDate(item.date)}: ${item.count} items`}
                >
                  <span className="oi-bar-value">
                    {item.count > 0 ? item.count : ""}
                  </span>
                  <span className="oi-bar-track">
                    <span
                      className="oi-bar"
                      style={{ height: `${height}%` }}
                    />
                  </span>
                  <span className="oi-bar-date">
                    {formatDate(item.date)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="oi-chart-hint">
            <span className="oi-hint-dot" />
            Select any bar to view issues created on that date
          </div>
        </>
      )}
    </section>
  );
}

function IssueExplorer({ issues, title, onClear }) {
  return (
    <section className="oi-card oi-issue-explorer">
      <div className="oi-card-heading">
        <div>
          <span className="oi-section-kicker">LIVE DATA EXPLORER</span>
          <h3>{title}</h3>
          <p>{number(issues.length)} matching Jira issues</p>
        </div>

        <button
          type="button"
          className="oi-clear-button"
          onClick={onClear}
        >
          Clear filter
        </button>
      </div>

      {issues.length === 0 ? (
        <div className="oi-empty">
          No Jira issues match this selection.
        </div>
      ) : (
        <div className="oi-issue-table-wrap">
          <table className="oi-issue-table">
            <thead>
              <tr>
                <th>Issue</th>
                <th>Project</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Assignee</th>
              </tr>
            </thead>
            <tbody>
              {issues.slice(0, 50).map((issue) => (
                <tr key={issue.id || issue.key}>
                  <td>
                    <strong>{issue.key}</strong>
                    <span>{issue.summary}</span>
                  </td>
                  <td>{issue.projectKey}</td>
                  <td>
                    <span className="oi-table-tag">
                      {issue.priority}
                    </span>
                  </td>
                  <td>{issue.status}</td>
                  <td>{issue.assignee}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {issues.length > 50 && (
            <p className="oi-table-note">
              Showing the first 50 matching issues.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function IncidentAnalytics({ analytics, loading, error, onRefresh }) {
  const [days, setDays] = useState(30);
  const [selectedPriority, setSelectedPriority] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);

  const issues = analytics?.issues || [];
  const trends = analytics?.trends || [];
  const priorities = analytics?.priorities || [];
  const statuses = analytics?.statuses || [];
  const projects = analytics?.projects || [];
  const components = analytics?.components || [];

  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      if (
        selectedPriority &&
        issue.priority !== selectedPriority
      ) return false;

      if (
        selectedStatus &&
        issue.status !== selectedStatus
      ) return false;

      if (
        selectedProject &&
        issue.projectKey !== selectedProject
      ) return false;

      if (
        selectedDate &&
        issue.createdDate !== selectedDate
      ) return false;

      return true;
    });
  }, [
    issues,
    selectedPriority,
    selectedStatus,
    selectedProject,
    selectedDate,
  ]);

  const hasFilters = Boolean(
    selectedPriority ||
    selectedStatus ||
    selectedProject ||
    selectedDate
  );

  function clearFilters() {
    setSelectedPriority(null);
    setSelectedStatus(null);
    setSelectedProject(null);
    setSelectedDate(null);
  }

  if (loading && !analytics) {
    return (
      <div className="oi-state">
        <div className="oi-loader" />
        <h3>Preparing operational intelligence</h3>
        <p>Collecting Jira data across accessible projects...</p>
      </div>
    );
  }

  if (error && !analytics) {
    return (
      <div className="oi-state oi-error">
        <h3>Analytics unavailable</h3>
        <p>{error}</p>
        <button type="button" onClick={onRefresh}>
          Try again
        </button>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="oi-state">
        <h3>No analytics available</h3>
        <button type="button" onClick={onRefresh}>
          Refresh analytics
        </button>
      </div>
    );
  }

  const resolvedCount = analytics.resolution?.resolvedCount || 0;
  const averageHours = analytics.resolution?.averageHours;
  const maxProjectCount = Math.max(
    ...projects.map((project) => project.count || 0),
    1
  );

  return (
    <div className="incident-analytics oi-dashboard">
      <header className="oi-header">
        <div>
          <span className="oi-eyebrow">
            <span className="oi-eyebrow-line" />
            PERFORMANCE INTELLIGENCE
          </span>
          <h2>Operational Analytics</h2>
          <p>
            Understand workload, resolution performance and operational
            trends across your Jira workspace.
          </p>
        </div>

        <button
          type="button"
          className="oi-refresh-button"
          onClick={onRefresh}
          disabled={loading}
        >
          <span className={loading ? "oi-refresh-spin" : ""}>↻</span>
          {loading ? "Refreshing..." : "Refresh data"}
        </button>
      </header>

      {analytics.isSampled && (
        <div className="oi-warning">
          <strong>Partial dataset</strong>
          <span>
            Jira reports {number(analytics.totalLast30Days)} work items.
            This dashboard retrieved {number(analytics.retrievedRecords)}.
            Charts are based on retrieved records.
          </span>
        </div>
      )}

      {error && (
        <div className="oi-warning">
          Refresh failed: {error}. Showing previously loaded data.
        </div>
      )}

      <section className="oi-kpi-grid">
        <button
          type="button"
          className="oi-kpi"
          onClick={clearFilters}
        >
          <span className="oi-kpi-icon blue">▤</span>
          <span className="oi-kpi-label">Work items created</span>
          <strong>{number(analytics.totalLast30Days)}</strong>
          <small>Approximate · Last 30 days</small>
        </button>

        <button
          type="button"
          className="oi-kpi"
          onClick={clearFilters}
        >
          <span className="oi-kpi-icon purple">◈</span>
          <span className="oi-kpi-label">Records analyzed</span>
          <strong>{number(analytics.retrievedRecords)}</strong>
          <small>Records used in analytics</small>
        </button>

        <button
          type="button"
          className="oi-kpi"
          onClick={() => {
            clearFilters();
            setSelectedStatus("Done");
          }}
        >
          <span className="oi-kpi-icon green">◷</span>
          <span className="oi-kpi-label">Average resolution</span>
          <strong>{formatHours(averageHours)}</strong>
          <small>Based on {number(resolvedCount)} resolved records</small>
        </button>

        <button
          type="button"
          className="oi-kpi"
          onClick={clearFilters}
        >
          <span className="oi-kpi-icon orange">▦</span>
          <span className="oi-kpi-label">Projects represented</span>
          <strong>{number(projects.length)}</strong>
          <small>With work items in this period</small>
        </button>
      </section>

      <TrendChart
        trends={trends}
        days={days}
        setDays={setDays}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
      />

      <div className="oi-chart-grid">
        <DonutChart
          title="Priority distribution"
          items={priorities}
          selected={selectedPriority}
          onSelect={(value) => {
            setSelectedPriority(value);
            setSelectedStatus(null);
            setSelectedProject(null);
          }}
          centerLabel="Issues"
        />

        <DonutChart
          title="Status distribution"
          items={statuses}
          selected={selectedStatus}
          onSelect={(value) => {
            setSelectedStatus(value);
            setSelectedPriority(null);
            setSelectedProject(null);
          }}
          centerLabel="Issues"
        />
      </div>

      <section className="oi-card oi-project-card">
        <div className="oi-card-heading">
          <div>
            <span className="oi-section-kicker">WORKLOAD DISTRIBUTION</span>
            <h3>Project workload</h3>
            <p>Compare work item volume across projects</p>
          </div>
          <span className="oi-card-meta">{projects.length} projects</span>
        </div>

        {projects.length === 0 ? (
          <div className="oi-empty">No project data available</div>
        ) : (
          <div className="oi-project-grid">
            {projects.map((project, index) => (
              <button
                type="button"
                key={project.key}
                className={`oi-project-item ${
                  selectedProject === project.key ? "selected" : ""
                }`}
                onClick={() => {
                  setSelectedProject(
                    selectedProject === project.key
                      ? null
                      : project.key
                  );
                  setSelectedPriority(null);
                  setSelectedStatus(null);
                }}
              >
                <div className="oi-project-top">
                  <span className="oi-project-avatar">
                    {project.key.slice(0, 2)}
                  </span>
                  <span className="oi-project-details">
                    <strong>{project.key}</strong>
                    <small>{project.name}</small>
                  </span>
                  <strong className="oi-project-count">
                    {number(project.count)}
                  </strong>
                </div>

                <div className="oi-project-track">
                  <span
                    style={{
                      width: `${(project.count / maxProjectCount) * 100}%`,
                      background: COLORS[index % COLORS.length],
                    }}
                  />
                </div>
                <small className="oi-project-hint">
                  {selectedProject === project.key
                    ? "Selected · Click to clear"
                    : "Select to explore issues"}
                </small>
              </button>
            ))}
          </div>
        )}
      </section>

      {components.length > 0 && (
        <section className="oi-card oi-components-card">
          <div className="oi-card-heading">
            <div>
              <span className="oi-section-kicker">TECHNICAL LANDSCAPE</span>
              <h3>Top components</h3>
            </div>
            <span className="oi-card-meta">Top {components.length}</span>
          </div>

          <div className="oi-component-list">
            {components.map((component, index) => (
              <div className="oi-component-item" key={component.name}>
                <span
                  className="oi-component-dot"
                  style={{ background: COLORS[index % COLORS.length] }}
                />
                <span>{component.name}</span>
                <strong>{number(component.count)}</strong>
              </div>
            ))}
          </div>
        </section>
      )}

      {hasFilters && (
        <IssueExplorer
          issues={filteredIssues}
          title={[
            selectedPriority,
            selectedStatus,
            selectedProject,
            selectedDate ? formatDate(selectedDate) : null,
          ].filter(Boolean).join(" · ") || "Filtered Jira issues"}
          onClear={clearFilters}
        />
      )}

      <footer className="oi-footer">
        <span>
          <i /> Data from accessible Jira projects
        </span>
        <span>
          {analytics.generatedAt
            ? `Updated ${new Date(analytics.generatedAt).toLocaleString()}`
            : "Live analytics"}
        </span>
      </footer>
    </div>
  );
}

export default IncidentAnalytics;
