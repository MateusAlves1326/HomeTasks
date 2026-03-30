import { pool } from "../config/db";
import { hashPassword } from "../utils/password";
import { Family, PublicUser, Role } from "../types/domain";

type DbFamily = Family;

type DbMember = {
  id: number;
  name: string;
  email: string;
  role: Role;
  created_at: string;
};

type CreateMemberInput = {
  familyId: number;
  name: string;
  email: string;
  password: string;
  role: Role;
};

export async function getFamilyWithMembers(familyId: number): Promise<DbFamily & { members: DbMember[] }> {
  const families = await pool.query<DbFamily>(
    "SELECT id, name, plan, subscription_status, created_at FROM families WHERE id = $1 LIMIT 1",
    [familyId]
  );

  if (families.rows.length === 0) {
    const error = new Error("Family not found") as Error & { statusCode?: number };
    error.statusCode = 404;
    throw error;
  }

  const members = await pool.query<DbMember>(
    "SELECT id, name, email, role, created_at FROM users WHERE family_id = $1 AND is_active = true ORDER BY created_at ASC",
    [familyId]
  );

  return {
    ...families.rows[0],
    members: members.rows
  };
}

export async function createMember({
  familyId,
  name,
  email,
  password,
  role
}: CreateMemberInput): Promise<PublicUser> {
  const existing = await pool.query<{ id: number }>("SELECT id FROM users WHERE email = $1 LIMIT 1", [
    email
  ]);

  if (existing.rows.length > 0) {
    const error = new Error("Email already registered") as Error & { statusCode?: number };
    error.statusCode = 409;
    throw error;
  }

  const passwordHash = await hashPassword(password);

  const result = await pool.query<{ id: number }>(
    "INSERT INTO users (family_id, name, email, password_hash, role) VALUES ($1, $2, $3, $4, $5) RETURNING id",
    [familyId, name, email, passwordHash, role]
  );

  return {
    id: result.rows[0].id,
    family_id: familyId,
    name,
    email,
    role
  };
}
