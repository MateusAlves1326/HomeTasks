import { pool } from "../config/db";
import { hashPassword, comparePassword } from "../utils/password";
import { signAccessToken } from "../utils/jwt";
import { PublicUser } from "../types/domain";

type RegisterInput = {
  name: string;
  email: string;
  password: string;
};

type LoginInput = {
  email: string;
  password: string;
};

type DbUser = {
  id: number;
  family_id: number;
  name: string;
  email: string;
  password_hash: string;
  role: "parent" | "child";
};

type AuthResult = {
  user: PublicUser;
  token: string;
};

export async function registerParent({ name, email, password }: RegisterInput): Promise<AuthResult> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existingUsers = await client.query<{ id: number }>(
      "SELECT id FROM users WHERE email = $1 LIMIT 1",
      [email]
    );

    if (existingUsers.rows.length > 0) {
      const error = new Error("Email already registered") as Error & { statusCode?: number };
      error.statusCode = 409;
      throw error;
    }

    const familyResult = await client.query<{ id: number }>(
      "INSERT INTO families (name, plan, subscription_status) VALUES ($1, 'free', 'active') RETURNING id",
      [`Familia ${name}`]
    );
    const familyId = familyResult.rows[0].id;

    const passwordHash = await hashPassword(password);

    const userResult = await client.query<{ id: number }>(
      "INSERT INTO users (family_id, name, email, password_hash, role) VALUES ($1, $2, $3, $4, 'parent') RETURNING id",
      [familyId, name, email, passwordHash]
    );
    const userId = userResult.rows[0].id;

    await client.query("COMMIT");

    const user: PublicUser = {
      id: userId,
      family_id: familyId,
      name,
      email,
      role: "parent"
    };

    const token = signAccessToken(user);

    return { user, token };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function login({ email, password }: LoginInput): Promise<AuthResult> {
  const users = await pool.query<DbUser>(
    "SELECT id, family_id, name, email, password_hash, role FROM users WHERE email = $1 AND is_active = true LIMIT 1",
    [email]
  );

  if (users.rows.length === 0) {
    const error = new Error("Invalid credentials") as Error & { statusCode?: number };
    error.statusCode = 401;
    throw error;
  }

  const user = users.rows[0];
  const isValidPassword = await comparePassword(password, user.password_hash);

  if (!isValidPassword) {
    const error = new Error("Invalid credentials") as Error & { statusCode?: number };
    error.statusCode = 401;
    throw error;
  }

  const sanitizedUser: PublicUser = {
    id: user.id,
    family_id: user.family_id,
    name: user.name,
    email: user.email,
    role: user.role
  };

  const token = signAccessToken(sanitizedUser);

  return { user: sanitizedUser, token };
}
