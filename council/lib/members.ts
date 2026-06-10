import type { MemberId } from "./types";

export const MEMBER_ORDER: MemberId[] = [
  "stranger",
  "challenger",
  "ally",
  "strategist",
  "realist",
];

export const MEMBER_LABEL: Record<MemberId, string> = {
  challenger: "The Challenger",
  ally: "The Ally",
  stranger: "The Stranger",
  strategist: "The Strategist",
  realist: "The Realist",
};

export const MEMBER_TAGLINE: Record<MemberId, string> = {
  challenger: "Adversarial. Attacks the load-bearing assumption.",
  ally: "Warm. Names what's actually hard.",
  stranger: "No context. Asks first-principles questions.",
  strategist: "Long view. Second-order effects, optionality.",
  realist: "Monday morning. One concrete first action.",
};

export const MEMBER_BORDER: Record<MemberId, string> = {
  challenger: "border-challenger",
  ally: "border-ally",
  stranger: "border-stranger",
  strategist: "border-strategist",
  realist: "border-realist",
};
