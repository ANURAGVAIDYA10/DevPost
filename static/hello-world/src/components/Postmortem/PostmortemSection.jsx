
import React from "react";

export default function PostmortemSection({ title, children }) {
  return (
    <section className="postmortem-section">
      <h3>{title}</h3>
      <div className="postmortem-section-content">
        {children}
      </div>
    </section>
  );
}
