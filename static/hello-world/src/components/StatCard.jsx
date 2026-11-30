import React from "react";

function StatCard({ item, loading }) {
  return (
    <div className="stat-card">

      <span className="stat-icon">
        {item.icon}
      </span>

      <p>{item.title}</p>

      <h2>
        {loading ? "..." : item.value}
      </h2>

    </div>
  );
}

export default StatCard;