
import React from "react";

function EaziLogo({ className = "" }) {
  return (
    <div
      className={`eazi-brand-symbol ${className}`}
      aria-label="Eazi Solutions EZ logo"
    >
      <svg
        viewBox="0 0 64 64"
        className="eazi-logo-svg"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ezBackground" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#718BFF" />
            <stop offset="100%" stopColor="#5141C9" />
          </linearGradient>

          <linearGradient id="ezAccent" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#A9D9FF" />
          </linearGradient>
        </defs>

        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="18"
          fill="url(#ezBackground)"
        />

        <path
          d="M28 17H14V47H28M14 32H25"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <path
          d="M31 17H49L31 47H49"
          fill="none"
          stroke="url(#ezAccent)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <path
          d="M8 9L10 7"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.6"
        />
      </svg>
    </div>
  );
}

export default EaziLogo;
