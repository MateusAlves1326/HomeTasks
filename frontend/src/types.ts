export type Role = "parent" | "child";

export type AuthUser = {
  id: number;
  family_id: number;
  name: string;
  email: string;
  role: Role;
};

export type AuthResponse = {
  user: AuthUser;
  token: string;
};

export type Task = {
  id: number;
  family_id: number;
  title: string;
  description: string | null;
  responsible_id: number;
  created_by: number;
  status: "pending" | "completed";
  due_at: string;
  completed_at: string | null;
  created_at: string;
};

export type FamilyMember = {
  id: number;
  name: string;
  email: string;
  role: Role;
  created_at: string;
};

export type FamilyResponse = {
  id: number;
  name: string;
  plan: "free" | "premium";
  subscription_status: "active" | "canceled" | "past_due";
  created_at: string;
  members: FamilyMember[];
};
