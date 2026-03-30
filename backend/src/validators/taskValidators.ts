import { z } from "zod";

const dueAtSchema = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: "due_at must be a valid datetime"
  });

export const createTaskSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(1000).optional(),
  responsible_id: z.number().int().positive(),
  due_at: dueAtSchema
});
