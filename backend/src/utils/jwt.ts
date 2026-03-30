import jwt, { JwtPayload, SignOptions } from "jsonwebtoken";
import { env } from "../config/env";

type TokenUser = {
  id: number;
  family_id: number;
  role: "parent" | "child";
  email: string;
};

type AccessTokenPayload = JwtPayload & {
  sub: string;
  family_id: number;
  role: "parent" | "child";
  email: string;
};

export function signAccessToken(user: TokenUser): string {
  const options: SignOptions = {
    expiresIn: env.jwt.expiresIn as SignOptions["expiresIn"]
  };

  return jwt.sign(
    {
      sub: String(user.id),
      family_id: user.family_id,
      role: user.role,
      email: user.email
    },
    env.jwt.secret,
    options
  );
}

export function verifyToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.jwt.secret) as AccessTokenPayload;
}
