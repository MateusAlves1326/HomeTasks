import { NextFunction, Request, Response } from "express";
import { createMember, getFamilyWithMembers } from "../services/familyService";
import { Role } from "../types/domain";

type CreateMemberBody = {
  name: string;
  email: string;
  password: string;
  role: Role;
};

export async function getMyFamily(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const family = await getFamilyWithMembers(req.user.family_id);
    res.status(200).json(family);
  } catch (error) {
    next(error);
  }
}

export async function createFamilyMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const body = req.validatedBody as CreateMemberBody;
    const member = await createMember({
      familyId: req.user.family_id,
      ...body
    });

    res.status(201).json(member);
  } catch (error) {
    next(error);
  }
}
