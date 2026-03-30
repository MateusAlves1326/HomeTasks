import { pool } from "../config/db";
import { TaskStatus } from "../types/domain";

type CreateTaskInput = {
  familyId: number;
  title: string;
  description?: string;
  dueAt: string;
  responsibleId: number;
  createdBy: number;
};

type ListTasksInput = {
  familyId: number;
  userId: number;
  role: "parent" | "child";
  status?: string;
};

type CompleteTaskInput = {
  taskId: number;
  userId: number;
  role: "parent" | "child";
  familyId: number;
};

type DbTask = {
  id: number;
  family_id: number;
  title: string;
  description: string | null;
  responsible_id: number;
  created_by: number;
  status: TaskStatus;
  due_at: string;
  completed_at: string | null;
  created_at: string;
};

async function ensureUserInFamily(userId: number, familyId: number): Promise<boolean> {
  const users = await pool.query<{ id: number }>(
    "SELECT id FROM users WHERE id = $1 AND family_id = $2 AND is_active = true LIMIT 1",
    [userId, familyId]
  );

  return users.rows.length > 0;
}

export async function createTask({
  familyId,
  title,
  description,
  dueAt,
  responsibleId,
  createdBy
}: CreateTaskInput): Promise<DbTask> {
  const isMember = await ensureUserInFamily(responsibleId, familyId);

  if (!isMember) {
    const error = new Error("Responsible user must belong to same family") as Error & {
      statusCode?: number;
    };
    error.statusCode = 400;
    throw error;
  }

  const taskResult = await pool.query<DbTask>(
    "INSERT INTO tasks (family_id, title, description, responsible_id, created_by, due_at, status) VALUES ($1, $2, $3, $4, $5, $6, 'pending') RETURNING id, family_id, title, description, responsible_id, created_by, status, due_at, completed_at, created_at",
    [familyId, title, description || null, responsibleId, createdBy, dueAt]
  );

  return taskResult.rows[0];
}

export async function listTasks({ familyId, userId, role, status }: ListTasksInput): Promise<DbTask[]> {
  let sql =
    "SELECT id, family_id, title, description, responsible_id, created_by, status, due_at, completed_at, created_at FROM tasks WHERE family_id = $1";
  const params: Array<number | string> = [familyId];
  let paramIndex = 2;

  if (role === "child") {
    sql += ` AND responsible_id = $${paramIndex}`;
    params.push(userId);
    paramIndex += 1;
  }

  if (status) {
    sql += ` AND status = $${paramIndex}`;
    params.push(status);
    paramIndex += 1;
  }

  sql += " ORDER BY due_at ASC, created_at DESC";

  const tasks = await pool.query<DbTask>(sql, params);
  return tasks.rows;
}

export async function completeTask({
  taskId,
  userId,
  role,
  familyId
}: CompleteTaskInput): Promise<{ alreadyCompleted: boolean }> {
  const tasks = await pool.query<{
    id: number;
    family_id: number;
    responsible_id: number;
    status: TaskStatus;
  }>("SELECT id, family_id, responsible_id, status FROM tasks WHERE id = $1 LIMIT 1", [taskId]);

  if (tasks.rows.length === 0) {
    const error = new Error("Task not found") as Error & { statusCode?: number };
    error.statusCode = 404;
    throw error;
  }

  const task = tasks.rows[0];

  if (task.family_id !== familyId) {
    const error = new Error("Forbidden") as Error & { statusCode?: number };
    error.statusCode = 403;
    throw error;
  }

  if (role === "child" && task.responsible_id !== userId) {
    const error = new Error("Child can complete only own tasks") as Error & { statusCode?: number };
    error.statusCode = 403;
    throw error;
  }

  if (task.status === "completed") {
    return { alreadyCompleted: true };
  }

  await pool.query("UPDATE tasks SET status = 'completed', completed_at = NOW() WHERE id = $1", [taskId]);

  return { alreadyCompleted: false };
}
