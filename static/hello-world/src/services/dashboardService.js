import { invoke } from "@forge/bridge";

export function getDashboardData() {
  return invoke("getDashboardData");
}