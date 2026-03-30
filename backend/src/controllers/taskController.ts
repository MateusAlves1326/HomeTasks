import { NextFunction, Request, Response } from "express";
import { completeTask, createTask, listTasks } from "../services/taskService";

type CreateTaskBody = {
  title: string;
  description?: string;
  due_at: string;
  responsible_id: number;
};

export async function createTaskController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const body = req.validatedBody as CreateTaskBody;

    const task = await createTask({
      familyId: req.user.family_id,
      title: body.title,
      description: body.description,
      dueAt: body.due_at,
      responsibleId: body.responsible_id,
      createdBy: req.user.id
    });

    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
}

export async function listTasksController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const tasks = await listTasks({
      familyId: req.user.family_id,
      userId: req.user.id,
      role: req.user.role,
      status: req.query.status as string | undefined
    });

    res.status(200).json(tasks);
  } catch (error) {
    next(error);
  }
}

export async function completeTaskController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const taskId = Number(req.params.id);

    if (Number.isNaN(taskId)) {
      res.status(400).json({ error: "Invalid task id" });
      return;
    }

    const result = await completeTask({
      taskId,
      userId: req.user.id,
      role: req.user.role,
      familyId: req.user.family_id
    });

    res.status(200).json({
      message: result.alreadyCompleted ? "Task already completed" : "Task completed"
    });
  } catch (error) {
    next(error);
  }
}
