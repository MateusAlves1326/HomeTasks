import { Router } from "express";
import {
  completeTaskController,
  createTaskController,
  listTasksController
} from "../controllers/taskController";
import { authMiddleware, requireParent } from "../middlewares/authMiddleware";
import { validateRequest } from "../middlewares/validateRequest";
import { createTaskSchema } from "../validators/taskValidators";

const router = Router();

router.use(authMiddleware);

router.post("/", requireParent, validateRequest(createTaskSchema), createTaskController);
router.get("/", listTasksController);
router.patch("/:id/complete", completeTaskController);

export default router;
