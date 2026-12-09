
export const TRIAGE_RULES = [
  {
    category: "Payment",
    team: "Payments Team",
    keywords: [
      "payment", "payments", "gateway", "transaction",
      "checkout", "refund", "billing", "merchant"
    ],
  },
  {
    category: "Authentication",
    team: "Identity Team",
    keywords: [
      "login", "authentication", "auth failure", "token",
      "password", "access denied", "authorization", "session"
    ],
  },
  {
    category: "Database",
    team: "Database Team",
    keywords: [
      "database", "db connection", "sql", "query",
      "connection pool", "deadlock", "postgres",
      "mysql", "database connectivity"
    ],
  },
  {
    category: "Infrastructure",
    team: "Platform Team",
    keywords: [
      "server", "infrastructure", "deployment", "network",
      "dns", "container", "kubernetes", "host", "cloud"
    ],
  },
  {
    category: "Performance",
    team: "Performance Engineering Team",
    keywords: [
      "slow", "latency", "timeout", "response time",
      "performance", "high cpu", "memory usage"
    ],
  },
];
