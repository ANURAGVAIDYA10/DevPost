
import React, { useEffect, useState } from "react";

import useDashboard from "../hooks/useDashboard";

import Header from "../components/Header";
import EaziLogo from "../components/EaziLogo";

import RecentIssues from "../components/RecentIssues";
import InvestigationPanel from "../components/InvestigationPanel";
import IncidentAnalytics from "../components/IncidentAnalytics";

import IncidentTriage from "../components/Triage/IncidentTriage";
import ResolutionPlanner from "../components/ResolutionPlanner/ResolutionPlanner";
import Postmortem from "../components/Postmortem/Postmortem";
import ChangeImpact from "../components/ChangeImpact/ChangeImpact";

import "../styles/triage.css";
import "../styles/changeImpact.css";
import "../styles/dashboard.css";

const WORKFLOW_STEPS = [
  {
    id: 1,
    title: "Incident Investigation",
    description: "Investigate the incident and identify its root cause.",
    shortTitle: "Investigation",
  },
  {
    id: 2,
    title: "Change Impact Analysis",
    description: "Identify potentially affected issues and assess change risk.",
    shortTitle: "Change Impact",
  },
  {
    id: 3,
    title: "Smart Incident Triage",
    description: "Review AI recommendations and record your decision.",
    shortTitle: "Smart Triage",
  },
  {
    id: 4,
    title: "Resolution Planner",
    description: "Complete the recommended incident resolution actions.",
    shortTitle: "Resolution",
  },
  {
    id: 5,
    title: "Incident Postmortem",
    description: "Generate and review the final incident report.",
    shortTitle: "Postmortem",
  },
];

function Dashboard() {
  const [showAnalytics, setShowAnalytics] = useState(false);

  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState([]);
  const [progressIssueKey, setProgressIssueKey] = useState(null);

  const {
    dashboard,
    loading,
    error,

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
  } = useDashboard();

  const issueKey = selectedIssue?.key || selectedIssue?.issueKey || null;

  // ==========================================
  // RESTORE PROGRESS FOR SELECTED ISSUE
  // ==========================================

  useEffect(() => {
    if (!issueKey) {
      setCurrentStep(1);
      setCompletedSteps([]);
      setProgressIssueKey(null);
      return;
    }

    try {
      const savedProgress = localStorage.getItem(
        `incidentiq:workflow:${issueKey}`
      );

      if (savedProgress) {
        const parsed = JSON.parse(savedProgress);

        const savedCompletedSteps = Array.isArray(parsed.completedSteps)
          ? parsed.completedSteps.filter(
              (step) =>
                Number.isInteger(step) &&
                step >= 1 &&
                step <= WORKFLOW_STEPS.length
            )
          : [];

        const savedCurrentStep = Number(parsed.currentStep);

        const safeCurrentStep =
          Number.isInteger(savedCurrentStep) &&
          savedCurrentStep >= 1 &&
          savedCurrentStep <= WORKFLOW_STEPS.length
            ? savedCurrentStep
            : 1;

        setCompletedSteps(savedCompletedSteps);
        setCurrentStep(safeCurrentStep);
      } else {
        setCompletedSteps([]);
        setCurrentStep(1);
      }
    } catch (err) {
      console.error("Unable to restore workflow progress:", err);
      setCompletedSteps([]);
      setCurrentStep(1);
    }

    setProgressIssueKey(issueKey);
  }, [issueKey]);

  // ==========================================
  // SAVE PROGRESS
  // ==========================================

  useEffect(() => {
    if (!issueKey || progressIssueKey !== issueKey) {
      return;
    }

    try {
      localStorage.setItem(
        `incidentiq:workflow:${issueKey}`,
        JSON.stringify({
          currentStep,
          completedSteps,
        })
      );
    } catch (err) {
      console.error("Unable to save workflow progress:", err);
    }
  }, [issueKey, progressIssueKey, currentStep, completedSteps]);

  // ==========================================
  // STEP 1: INVESTIGATION + RCA
  // ==========================================

  useEffect(() => {
    if (
      !issueKey ||
      progressIssueKey !== issueKey ||
      investigating ||
      rcaLoading ||
      !investigation ||
      !rcaReport
    ) {
      return;
    }

    setCompletedSteps((previous) =>
      previous.includes(1) ? previous : [...previous, 1]
    );
  }, [
    issueKey,
    progressIssueKey,
    investigating,
    rcaLoading,
    investigation,
    rcaReport,
  ]);

  // ==========================================
  // STEP COMPLETION
  // ==========================================

  function handleStepComplete(step, result) {
    if (!issueKey || result?.issueKey !== issueKey) {
      return;
    }

    if (!result?.completed) {
      return;
    }

    setCompletedSteps((previous) =>
      previous.includes(step) ? previous : [...previous, step]
    );
  }

  // ==========================================
  // WORKFLOW NAVIGATION
  // ==========================================

  function goToNextStep() {
    if (!completedSteps.includes(currentStep)) {
      return;
    }

    if (currentStep >= WORKFLOW_STEPS.length) {
      return;
    }

    setCurrentStep((previous) =>
      Math.min(previous + 1, WORKFLOW_STEPS.length)
    );
  }

  function goToPreviousStep() {
    setCurrentStep((previous) => Math.max(previous - 1, 1));
  }
  function handleWorkflowDone() {
  const allStepsCompleted = WORKFLOW_STEPS.every((step) =>
    completedSteps.includes(step.id)
  );

  if (!allStepsCompleted) {
    return;
  }

  setCurrentStep(1);
  setShowAnalytics(false);

  // Return the user to the beginning of the workflow.
  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
}

  function goToStep(step) {
    if (step === currentStep) {
      return;
    }

    if (step < currentStep || completedSteps.includes(step)) {
      setCurrentStep(step);
    }
  }

  function toggleAnalytics() {
    setShowAnalytics((previous) => !previous);
  }

  const currentStepData = WORKFLOW_STEPS.find(
    (step) => step.id === currentStep
  );

  const currentStepCompleted = completedSteps.includes(currentStep);

  const workflowPercentage = Math.round(
    (completedSteps.length / WORKFLOW_STEPS.length) * 100
  );

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="incidentiq">

      <Header />

      {/* WELCOME */}

      <section className="welcome">
        <div className="welcome-content">

          <span className="welcome-eyebrow">
            INCIDENT INTELLIGENCE PLATFORM
          </span>

          <div className="welcome-title-row">
            <EaziLogo className="eazi-page-logo" />
            <h2>Incident Command Center</h2>
          </div>

          <p>
            Monitor, investigate and resolve incidents with
            intelligent, evidence-based insights.
          </p>

          <div className="project-indicator">
            <span className="project-indicator-dot" />

            <span>
              All Projects
              {dashboard?.projectCount !== undefined &&
                ` · ${dashboard.projectCount} accessible`}
            </span>
          </div>

        </div>

        <div className="dashboard-status">
          <span className="status-dot" />
          Development Environment
        </div>
      </section>

      {/* QUICK ACCESS */}

      <nav className="dashboard-nav" aria-label="Dashboard navigation">
        <span className="dashboard-nav-label">
          QUICK ACCESS
        </span>

        <div className="dashboard-nav-links">
          <button
            type="button"
            className={`dashboard-nav-analytics ${
              showAnalytics ? "active" : ""
            }`}
            onClick={toggleAnalytics}
            aria-expanded={showAnalytics}
            aria-controls="incident-analytics"
          >
            <i className="fa-solid fa-chart-line" />
            Analytics

            <i
              className={`fa-solid ${
                showAnalytics
                  ? "fa-chevron-up"
                  : "fa-chevron-down"
              } analytics-nav-chevron`}
            />
          </button>
        </div>
      </nav>

      {/* ANALYTICS */}

      {showAnalytics && (
        <section
          id="incident-analytics"
          className="dashboard-section analytics-section"
        >
          <IncidentAnalytics
            analytics={analytics}
            loading={analyticsLoading}
            error={analyticsError}
            onRefresh={refreshAnalytics}
          />
        </section>
      )}

      {/* LOADING */}

      {loading && (
        <div className="dashboard-message">
          <span className="loading-indicator" />
          Loading Jira data...
        </div>
      )}

      {/* ERROR */}

      {error && (
        <div className="dashboard-error" role="alert">
          <strong>Unable to load Jira data</strong>
          <p>{error}</p>
        </div>
      )}

      {/* INCIDENT WORKFLOW */}

      <section className="incident-workflow">

        {/* WORKFLOW HEADER */}

        <div className="workflow-header">
          <div>
            <span className="workflow-eyebrow">
              GUIDED INCIDENT RESPONSE
            </span>

            <h2>Incident Resolution Workflow</h2>

            <p>
              Complete each stage to move from incident detection
              to final postmortem.
            </p>
          </div>

          <div className="workflow-progress-summary">
            <strong>
              {completedSteps.length} / 5
            </strong>
            <span>Steps completed</span>
          </div>
        </div>

        {/* PROGRESS BAR */}

        <div className="workflow-progress-track">
          <div
            className="workflow-progress-fill"
            style={{ width: `${workflowPercentage}%` }}
          />
        </div>

        {/* STEP NAVIGATION */}

        <div className="workflow-step-navigation">
          {WORKFLOW_STEPS.map((step) => {
            const completed = completedSteps.includes(step.id);
            const active = currentStep === step.id;
            const locked = step.id > currentStep && !completed;

            return (
              <button
                key={step.id}
                type="button"
                className={[
                  "workflow-step-button",
                  active ? "active" : "",
                  completed ? "completed" : "",
                  locked ? "locked" : "",
                ].join(" ")}
                onClick={() => goToStep(step.id)}
                disabled={locked}
                aria-current={active ? "step" : undefined}
              >
                <span className="workflow-step-number">
                  {completed ? "✓" : step.id}
                </span>

                <span className="workflow-step-title">
                  {step.shortTitle}
                </span>
              </button>
            );
          })}
        </div>

        {/* CURRENT STEP */}

        <div className="workflow-current-step">
          <div>
            <span>STEP {currentStep} OF 5</span>

            <h3>{currentStepData?.title}</h3>

            <p>{currentStepData?.description}</p>
          </div>

          {currentStepCompleted && (
            <span className="workflow-completed-badge">
              <i className="fa-solid fa-circle-check" />
              Completed
            </span>
          )}
        </div>

        {/* SELECTED INCIDENT */}

        {selectedIssue && (
          <div className="workflow-selected-issue">
            <span>Working on incident</span>
            <strong>{issueKey}</strong>
            <span>{selectedIssue.summary}</span>
          </div>
        )}

        {/* WORKFLOW CONTENT */}

        <div className="workflow-content">

          {/* ==================================
              STEP 1: INVESTIGATION
          ================================== */}

          <div
            className="workflow-step-content"
            style={{
              display: currentStep === 1 ? "block" : "none",
            }}
          >

            {/* FULL-WIDTH RECENT ISSUES */}

            <section
              id="recent-issues"
              className="dashboard-section workflow-recent-issues"
            >
              <RecentIssues
                issues={dashboard?.recentIssues || []}
                loading={loading}
                investigating={investigating}
                rcaLoading={rcaLoading}
                onInvestigate={investigateIssue}
              />
            </section>

            {/* FULL-WIDTH INVESTIGATION */}

            <section
              id="investigation"
              className="dashboard-section workflow-investigation"
            >
              <InvestigationPanel
                selectedIssue={selectedIssue}
                investigating={investigating}
                investigation={investigation}
                investigationError={investigationError}

                rcaLoading={rcaLoading}
                rcaReport={rcaReport}
                rcaError={rcaError}

                timeline={timeline}
                timelineLoading={timelineLoading}
                timelineError={timelineError}

                similarIncidents={similarIncidents}
                similarLoading={similarLoading}
                similarError={similarError}

                onRunRCA={runRCA}
                onRefreshTimeline={loadTimeline}
                onRefreshSimilar={loadSimilarIncidents}
              />
            </section>

            {!selectedIssue && (
              <p className="workflow-hint">
                Select an incident from Recent Issues to begin.
              </p>
            )}

            {selectedIssue && (!investigation || !rcaReport) && (
              <p className="workflow-hint">
                Complete the investigation and generate the Root Cause
                Analysis report to unlock the next step.
              </p>
            )}

          </div>

          {/* ==================================
              STEP 2: CHANGE IMPACT
          ================================== */}

          <div
            className="workflow-step-content"
            style={{
              display: currentStep === 2 ? "block" : "none",
            }}
          >
            <ChangeImpact
              selectedIssue={selectedIssue}
              onComplete={(result) => handleStepComplete(2, result)}
            />
          </div>

          {/* ==================================
              STEP 3: SMART TRIAGE
          ================================== */}

          <div
            className="workflow-step-content"
            style={{
              display: currentStep === 3 ? "block" : "none",
            }}
          >
            <IncidentTriage
              selectedIssue={selectedIssue}
              onComplete={(result) => handleStepComplete(3, result)}
            />
          </div>

          {/* ==================================
              STEP 4: RESOLUTION PLANNER
          ================================== */}

          <div
            className="workflow-step-content"
            style={{
              display: currentStep === 4 ? "block" : "none",
            }}
          >
            <ResolutionPlanner
              selectedIssue={selectedIssue}
              rcaReport={rcaReport}
              plan={resolutionPlan}
              loading={resolutionLoading}
              error={resolutionError}
              onGeneratePlan={generatePlan}
              onComplete={(result) => handleStepComplete(4, result)}
            />
          </div>

          {/* ==================================
              STEP 5: POSTMORTEM
          ================================== */}

          <div
            className="workflow-step-content"
            style={{
              display: currentStep === 5 ? "block" : "none",
            }}
          >
            <Postmortem
              selectedIssue={selectedIssue}
              report={postmortem}
              loading={postmortemLoading}
              error={postmortemError}
              onGenerate={generateIncidentPostmortem}
              onComplete={(result) => handleStepComplete(5, result)}
            />
          </div>

        </div>

        {/* WORKFLOW NAVIGATION */}

        
{/* WORKFLOW NAVIGATION */}

<div className="workflow-navigation-actions">

  <button
    type="button"
    className="workflow-previous-button"
    onClick={goToPreviousStep}
    disabled={currentStep === 1}
  >
    <i className="fa-solid fa-arrow-left" />
    Previous
  </button>

  <div className="workflow-navigation-status">
    {currentStep === 5 && completedSteps.length === 5
      ? "All incident response stages have been completed."
      : currentStepCompleted
        ? "This step is complete. You can continue."
        : "Complete this step to continue."}
  </div>

  {currentStep === 5 ? (
    <button
      type="button"
      className="workflow-done-button"
      onClick={handleWorkflowDone}
      disabled={completedSteps.length !== 5}
    >
      <i className="fa-solid fa-check" />
      Done
    </button>
  ) : (
    <button
      type="button"
      className="workflow-next-button"
      onClick={goToNextStep}
      disabled={!currentStepCompleted}
    >
      Next Step
      <i className="fa-solid fa-arrow-right" />
    </button>
  )}

</div>


      </section>

      {/* FOOTER */}

      <footer className="dashboard-footer">
        <strong>IncidentIQ</strong>

        <span>
          From Incident to Insight. From Insight to Resolution.
        </span>
      </footer>

    </div>
  );
}

export default Dashboard;
