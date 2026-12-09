
import { useEffect, useState } from "react";

import {
  getDashboardData,
  getIncidentAnalytics,
} from "../services/dashboardService";
import { getLinkedIssues } from "../services/investigationService";
import { runIncidentRCA } from "../services/rcaService";
import { getIncidentTimeline } from "../services/timelineService";
import { getSimilarIncidents } from "../services/similarIncidentsService";
import { generateResolutionPlan } from "../services/resolutionPlannerService";
import { generatePostmortem } from "../services/postmortemService";
import '@fortawesome/fontawesome-free/css/all.min.css';


export default function useDashboard() {
  // ==========================================
  // DASHBOARD STATE
  // ==========================================

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ==========================================
// INCIDENT ANALYTICS STATE
// ==========================================

const [analytics, setAnalytics] = useState(null);
const [analyticsLoading, setAnalyticsLoading] = useState(true);
const [analyticsError, setAnalyticsError] = useState("");

  // ==========================================
  // INVESTIGATION STATE
  // ==========================================

  const [investigating, setInvestigating] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [investigation, setInvestigation] = useState(null);
  const [investigationError, setInvestigationError] = useState("");

  // ==========================================
  // RCA STATE
  // ==========================================

  const [rcaLoading, setRcaLoading] = useState(false);
  const [rcaReport, setRcaReport] = useState(null);
  const [rcaError, setRcaError] = useState("");

  // ==========================================
  // TIMELINE STATE
  // ==========================================

  const [timeline, setTimeline] = useState(null);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [timelineError, setTimelineError] = useState("");

  // ==========================================
  // SIMILAR INCIDENTS STATE
  // ==========================================

  const [similarIncidents, setSimilarIncidents] = useState(null);
  const [similarLoading, setSimilarLoading] = useState(false);
  const [similarError, setSimilarError] = useState("");

  // ==========================================
  // RESOLUTION PLANNER STATE
  // ==========================================

  const [resolutionPlan, setResolutionPlan] = useState(null);
  const [resolutionLoading, setResolutionLoading] = useState(false);
  const [resolutionError, setResolutionError] = useState("");

  // ==========================================
  // POSTMORTEM STATE
  // ==========================================

  const [postmortem, setPostmortem] = useState(null);
  const [postmortemLoading, setPostmortemLoading] = useState(false);
  const [postmortemError, setPostmortemError] = useState("");

  // ==========================================
// LOAD INCIDENT ANALYTICS
// ==========================================

async function refreshAnalytics() {
  try {
    setAnalyticsLoading(true);
    setAnalyticsError("");

    const result = await getIncidentAnalytics();

    if (!result?.success || !result?.analytics) {
      throw new Error(
        result?.error || "Unable to load incident analytics."
      );
    }

    setAnalytics(result.analytics);
  } catch (err) {
    console.error("IncidentIQ Analytics:", err);
    setAnalyticsError(
      err.message || "Unable to load incident analytics."
    );
    setAnalytics(null);
  } finally {
    setAnalyticsLoading(false);
  }
}
  // ==========================================
  // LOAD DASHBOARD
  // ==========================================

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        setLoading(true);

        const result = await getDashboardData();

        if (!result?.success) {
          throw new Error(
            result?.error || "Unable to load dashboard"
          );
        }

        if (active) {
          setDashboard(result);
          setError("");
        }
      } catch (err) {
        console.error("IncidentIQ dashboard:", err);

        if (active) {
          setError(err.message || "Unable to load dashboard");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboard();
refreshAnalytics();

    return () => {
      active = false;
    };
  }, []);

  // ==========================================
  // LOAD SIMILAR INCIDENTS
  // ==========================================

  async function loadSimilarIncidents(issueKey) {
    if (!issueKey) return;

    try {
      setSimilarLoading(true);
      setSimilarError("");

      const result = await getSimilarIncidents(issueKey);

      if (!result?.success) {
        throw new Error(
          result?.error || "Unable to find similar incidents"
        );
      }

      setSimilarIncidents(result);
    } catch (err) {
      console.error("IncidentIQ Similar Incidents:", err);

      setSimilarError(
        err.message || "Unable to find similar incidents"
      );

      setSimilarIncidents(null);
    } finally {
      setSimilarLoading(false);
    }
  }

  // ==========================================
  // LOAD INCIDENT TIMELINE
  // ==========================================

  async function loadTimeline(issueKey) {
    if (!issueKey) return;

    try {
      setTimelineLoading(true);
      setTimelineError("");

      const result = await getIncidentTimeline(issueKey);

      if (!result?.success) {
        throw new Error(
          result?.error || "Unable to load incident timeline"
        );
      }

      setTimeline(result);
    } catch (err) {
      console.error("IncidentIQ timeline:", err);

      setTimelineError(
        err.message || "Unable to load incident timeline"
      );

      setTimeline(null);
    } finally {
      setTimelineLoading(false);
    }
  }

  // ==========================================
  // INVESTIGATE INCIDENT
  // ==========================================

  async function investigateIssue(issue) {
    if (!issue?.key) return;

    try {
      setInvestigating(true);
      setSelectedIssue(issue);

      setInvestigation(null);
      setInvestigationError("");

      setRcaReport(null);
      setRcaError("");

      setTimeline(null);
      setTimelineError("");

      setSimilarIncidents(null);
      setSimilarError("");

      setResolutionPlan(null);
      setResolutionError("");

      setPostmortem(null);
      setPostmortemError("");

      const [investigationResult] = await Promise.all([
        getLinkedIssues(issue.key),
        loadTimeline(issue.key),
        loadSimilarIncidents(issue.key),
      ]);

      if (!investigationResult?.success) {
        throw new Error(
          investigationResult?.error || "Investigation failed"
        );
      }

      setInvestigation(investigationResult);
    } catch (err) {
      console.error("IncidentIQ investigation:", err);

      setInvestigationError(
        err.message || "Investigation failed"
      );
    } finally {
      setInvestigating(false);
    }
  }

  // ==========================================
  // RUN ROOT CAUSE ANALYSIS
  // ==========================================

  async function runRCA(issueKey) {
    if (!issueKey) return;

    try {
      setRcaLoading(true);
      setRcaReport(null);
      setRcaError("");

      setResolutionPlan(null);
      setResolutionError("");

      setPostmortem(null);
      setPostmortemError("");

      const result = await runIncidentRCA(issueKey);

      if (!result?.success) {
        throw new Error(
          result?.error || "Root cause analysis failed"
        );
      }

      if (!result.report) {
        throw new Error("RCA report was empty.");
      }

      setRcaReport(result.report);

      console.log("IncidentIQ RCA Report:", result.report);
    } catch (err) {
      console.error("IncidentIQ RCA:", err);

      setRcaError(
        err.message || "Root cause analysis failed"
      );
    } finally {
      setRcaLoading(false);
    }
  }

  // ==========================================
  // GENERATE RESOLUTION PLAN
  // ==========================================

  async function generatePlan() {
    if (!selectedIssue?.key) {
      setResolutionError("Please select an incident first.");
      return;
    }

    if (!rcaReport) {
      setResolutionError("Run Root Cause Analysis first.");
      return;
    }

    try {
      setResolutionLoading(true);
      setResolutionError("");

      const result = await generateResolutionPlan(
        selectedIssue.key,
        rcaReport
      );

      if (!result?.success || !result?.plan) {
        throw new Error(
          result?.error || "Unable to generate resolution plan."
        );
      }

      setResolutionPlan(result.plan);

      // A new plan means the previous postmortem is outdated.
      setPostmortem(null);
      setPostmortemError("");

      console.log("IncidentIQ Resolution Plan:", result.plan);
    } catch (err) {
      console.error("IncidentIQ Resolution Planner:", err);

      setResolutionError(
        err.message || "Unable to generate resolution plan."
      );

      setResolutionPlan(null);
    } finally {
      setResolutionLoading(false);
    }
  }

  // ==========================================
  // GENERATE POSTMORTEM
  // ==========================================

  async function generateIncidentPostmortem() {
    if (!selectedIssue?.key) {
      setPostmortemError("Please select an incident first.");
      return;
    }

    if (!rcaReport) {
      setPostmortemError(
        "Run Root Cause Analysis before generating a postmortem."
      );
      return;
    }

    try {
      setPostmortemLoading(true);
      setPostmortemError("");
      setPostmortem(null);

      const result = await generatePostmortem(
        selectedIssue.key,
        rcaReport,
        resolutionPlan
      );

      if (!result?.success || !result?.postmortem) {
        throw new Error(
          result?.error || "Unable to generate incident postmortem."
        );
      }

      setPostmortem(result.postmortem);

      console.log(
        "IncidentIQ Postmortem:",
        result.postmortem
      );
    } catch (err) {
      console.error("IncidentIQ Postmortem:", err);

      setPostmortemError(
        err.message || "Unable to generate incident postmortem."
      );
    } finally {
      setPostmortemLoading(false);
    }
  }

  // ==========================================
  // DASHBOARD STATISTICS
  // ==========================================

  const stats = [
    {
      title: "Total Issues",
      value: dashboard?.stats?.totalIssues ?? 0,
      icon: <i class="fa-solid fa-ticket"></i>,
    },
    {
      title: "Critical Issues",
      value: dashboard?.stats?.criticalIssues ?? 0,
      icon: <i class="fa-solid fa-exclamation"></i>,
    },
    {
      title: "Open Issues",
      value: dashboard?.stats?.openIssues ?? 0,
      icon: <i class="fa-solid fa-book-open-reader"></i>,
    },
    {
      title: "Resolved Issues",
      value: dashboard?.stats?.resolvedIssues ?? 0,
      icon: "✅",
    },
  ];

  // ==========================================
  // RETURN STATE AND FUNCTIONS
  // ==========================================

  return {
    dashboard,
    loading,
    error,
    stats,

    // Analytics
analytics,
analyticsLoading,
analyticsError,
refreshAnalytics,

    investigating,
    selectedIssue,
    investigation,
    investigationError,

    rcaLoading,
    rcaReport,
    rcaError,

    timeline,
    timelineLoading,
    timelineError,

    similarIncidents,
    similarLoading,
    similarError,

    resolutionPlan,
    resolutionLoading,
    resolutionError,

    postmortem,
    postmortemLoading,
    postmortemError,

    investigateIssue,
    runRCA,
    loadTimeline,
    loadSimilarIncidents,
    generatePlan,
    generateIncidentPostmortem,
  };
}
