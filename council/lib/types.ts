export type MemberId = "challenger" | "ally" | "stranger" | "strategist" | "realist";

export type Profile = {
  values?: string;
  goals?: string;
  constraints?: string;
  currentlyOnMind?: string;
};

export type Turn = {
  question: string;
  members: { id: MemberId; content: string }[];
  moderator: string;
};

export type CouncilRequest = {
  question: string;
  priorTurns: Turn[];
  profile: Profile | null;
};

export type CouncilEvent =
  | { type: "member_start"; id: MemberId }
  | { type: "member_complete"; id: MemberId; content: string }
  | { type: "member_error"; id: MemberId; error: string }
  | { type: "moderator_start" }
  | { type: "moderator_complete"; content: string }
  | { type: "moderator_error"; error: string }
  | { type: "done" };

export type Conversation = {
  id: string;
  title: string;
  turns: Turn[];
  createdAt: number;
  updatedAt: number;
};
