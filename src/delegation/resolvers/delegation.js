
import {
  getMyDelegationWorkload,
} from "../services/delegationJiraService";

import {
  searchDelegatees,
} from "../actions/searchDelegatees";
import { createDelegation } from "../actions/createDelegation";
import { getRaisedDelegations } from "../actions/getRaisedDelegations";
import { getIncomingDelegations } from "../actions/getIncomingDelegations";
import { decideDelegation } from "../actions/decideDelegation";
import { updateDelegation } from "../actions/updateDelegation";
import { deleteDelegation } from "../actions/deleteDelegation";

export function registerDelegationResolvers(resolver) {

  // Get current user's Jira workload
  resolver.define("getMyDelegationWorkload", async () => {
    try {
      const workload = await getMyDelegationWorkload();

      return {
        success: true,
        data: workload,
      };

    } catch (error) {
      console.error(
        "Delegation workload retrieval failed:",
        error
      );

      // Allow Forge to handle missing user authentication.
      if (
        error?.status === 401 ||
        error?.code === "NEEDS_AUTHENTICATION_ERR"
      ) {
        throw error;
      }

      return {
        success: false,
        error:
          error.message ||
          "Unable to retrieve delegation workload.",
      };
    }
  });


  // Search Jira users for delegation
  resolver.define("searchDelegatees", async ({ payload }) => {
    try {
      const users = await searchDelegatees(
        payload?.query
      );

      return {
        success: true,
        data: users,
      };

    } catch (error) {
      console.error(
        "Delegatee search failed:",
        error
      );

      return {
        success: false,
        error:
          error.message ||
          "Unable to search Jira users.",
      };
    }
  });

    // Create a delegation request
  resolver.define("createDelegation", async ({ payload }) => {
    try {
      return await createDelegation(payload);
    } catch (error) {
      console.error("Create delegation failed:", error);

      return {
        success: false,
        error: error.message || "Unable to create delegation request.",
      };
    }
  });
  resolver.define("getRaisedDelegations", async () => {
  try {
    return await getRaisedDelegations();
  } catch (error) {
    console.error("Get raised delegations failed:", error);

    return {
      success: false,
      error: error.message || "Unable to fetch raised delegations.",
    };
  }
});
resolver.define("getIncomingDelegations", async () => {
  try {
    return await getIncomingDelegations();
  } catch (error) {
    console.error("Get incoming delegations failed:", error);

    return {
      success: false,
      error: error.message || "Unable to fetch incoming delegations.",
    };
  }
});
resolver.define("decideDelegation", async ({ payload }) => {
  try {
    return await decideDelegation(payload);
  } catch (error) {
    console.error("Delegation decision failed:", error);

    return {
      success: false,
      error: error.message || "Unable to process delegation decision.",
    };
  }
});
  // Update an existing pending delegation request
  resolver.define("updateDelegation", async ({ payload }) => {
    try {
      return await updateDelegation(payload);
    } catch (error) {
      console.error("Update delegation failed:", error);

      return {
        success: false,
        error: error.message || "Unable to update delegation request.",
      };
    }
  });

  // Delete an existing pending delegation request
  resolver.define("deleteDelegation", async ({ payload }) => {
    try {
      return await deleteDelegation(payload?.requestId);
    } catch (error) {
      console.error("Delete delegation failed:", error);

      return {
        success: false,
        error: error.message || "Unable to delete delegation request.",
      };
    }
  });

}
