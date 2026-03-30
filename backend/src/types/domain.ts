export type Role = "parent" | "child";

export type PublicUser = {
  id: number;
  family_id: number;
  name: string;
  email: string;
  role: Role;
};

export type TaskStatus = "pending" | "completed";

export type Family = {
  id: number;
  name: string;
  plan: "free" | "premium";
  subscription_status: "active" | "canceled" | "past_due";
  created_at: string;
};
