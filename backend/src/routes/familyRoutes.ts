import { Router } from "express";
import { createFamilyMember, getMyFamily } from "../controllers/familyController";
import { authMiddleware, requireParent } from "../middlewares/authMiddleware";
import { validateRequest } from "../middlewares/validateRequest";
import { createMemberSchema } from "../validators/familyValidators";

const router = Router();

router.use(authMiddleware);

router.get("/me", getMyFamily);
router.post("/me/members", requireParent, validateRequest(createMemberSchema), createFamilyMember);

export default router;
