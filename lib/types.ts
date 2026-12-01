import type { Nation } from "./rules";

export interface Profile {
  nation: Nation;
  jointPurchase: boolean;
  income1: number;
  income2: number;
  savings: number;
  monthlySaving: number;
  targetPrice: number;
  depositPct: number;
  currentRent: number;
  hasLisa: boolean;
}

export const DEFAULT_PROFILE: Profile = {
  nation: "england",
  jointPurchase: false,
  income1: 40_000,
  income2: 0,
  savings: 10_000,
  monthlySaving: 600,
  targetPrice: 250_000,
  depositPct: 0.1,
  currentRent: 1_100,
  hasLisa: false,
};
