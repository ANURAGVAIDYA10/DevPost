
import Resolver from "@forge/resolver";

// ==========================================
// RESOLVER IMPORTS
// ==========================================

import {
  registerDashboardResolvers,
} from "./resolvers/dashboard";

import {
  registerRCAResolvers,
} from "./resolvers/rca";

import {
  registerTimelineResolvers,
} from "./resolvers/timeline";

import {
  registerSimilarIncidentResolvers,
} from "./resolvers/similarIncidents";

import {
  registerResolutionPlannerResolvers,
} from "./resolvers/resolutionPlanner";

import {
  registerPostmortemResolvers,
} from "./resolvers/postmortem";

import {
  runIncidentTriageResolver,
  approveIncidentTriageResolver,
} from "./resolvers/triage";

// ==========================================
// ROVO ACTION IMPORTS
// ==========================================

import {
  investigateIncidentAction,
} from "./actions/investigateIncident";

import {
  searchConfluenceKnowledge,
} from "./actions/searchConfluenceKnowledge";

import {
  getIncidentTimelineAction,
} from "./actions/getIncidentTimeline";

import {
  getSimilarIncidentsAction,
} from "./actions/getSimilarIncidents";

import {
  analyzeIncidentRCAAction,
} from "./actions/analyzeIncidentRCA";

import {
  generateResolutionPlanAction,
} from "./actions/generateResolutionPlan";

import {
  generateIncidentPostmortemAction,
} from "./actions/generateIncidentPostmortem";

import {
  runChangeImpactResolver,
} from "./resolvers/changeImpact";

// DELEGATION IMPORTS
import {
  registerDelegationResolvers,
} from "./delegation/resolvers/delegation";
import {
  handleDelegationIssueAssigned,
} from "./delegation/events/issueAssigned";
// ==========================================
// CREATE FORGE RESOLVER
// ==========================================

const resolver = new Resolver();

// ==========================================
// REGISTER RESOLVERS
// ==========================================

// Dashboard functionality
registerDashboardResolvers(resolver);

// Root Cause Analysis functionality
registerRCAResolvers(resolver);

// Incident Timeline functionality
registerTimelineResolvers(resolver);

// Similar Incidents functionality
registerSimilarIncidentResolvers(resolver);

// Resolution Planner functionality
registerResolutionPlannerResolvers(resolver);

// Postmortem functionality
registerPostmortemResolvers(resolver);

// Delegation Management functionality
registerDelegationResolvers(resolver);

// Smart Incident Triage functionality
resolver.define(
  "runIncidentTriage",
  runIncidentTriageResolver
);

resolver.define(
  "approveIncidentTriage",
  approveIncidentTriageResolver
);

// Change Impact Analysis
resolver.define(
  "runChangeImpactAnalysis",
  runChangeImpactResolver
);

// ==========================================
// EXPORT ROVO ACTION HANDLERS
// ==========================================

export {
  investigateIncidentAction,
  searchConfluenceKnowledge,
  getIncidentTimelineAction,
  getSimilarIncidentsAction,
  analyzeIncidentRCAAction,
  generateResolutionPlanAction,
  generateIncidentPostmortemAction,
};

// ==========================================
// EXPORT RESOLVER DEFINITIONS
// ==========================================

export const handler = resolver.getDefinitions();
export { handleDelegationIssueAssigned };
