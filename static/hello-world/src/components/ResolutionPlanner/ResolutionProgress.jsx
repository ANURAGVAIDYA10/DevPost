
import React from "react";

function ResolutionProgress({ actions = [] }) {
  const total = actions.length;

  const completed = actions.filter(
    (action) => action.status === "COMPLETED"
  ).length;

  const inProgress = actions.filter(
    (action) => action.status === "IN_PROGRESS"
  ).length;

  const percentage = total
    ? Math.round((completed / total) * 100)
    : 0;

  return (
    <div className="resolution-progress">
      <div className="resolution-progress-header">
        <div>
          <h4>Resolution Progress</h4>
          <p>Track your incident resolution activities</p>
        </div>

        <strong>{percentage}%</strong>
      </div>

      <div className="resolution-progress-track">
        <div
          className="resolution-progress-fill"
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="resolution-progress-stats">
        <div>
          <strong>{total}</strong>
          <span>Total Actions</span>
        </div>

        <div>
          <strong>{completed}</strong>
          <span>Completed</span>
        </div>

        <div>
          <strong>{inProgress}</strong>
          <span>In Progress</span>
        </div>

        <div>
          <strong>{total - completed - inProgress}</strong>
          <span>Pending</span>
        </div>
      </div>
    </div>
  );
}

export default ResolutionProgress;
