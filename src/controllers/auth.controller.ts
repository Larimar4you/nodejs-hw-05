import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import prisma from "../../prisma/client.ts";

import type {
  RegisterInput,
  LoginInput,
  RefreshInput,
} from "../validators/auth.validator.ts";

export const login = async (
  req: Request<{}, {}, LoginInput>,
  res: Response,
) => {
  const { username, password } = req.body;

  const user = await prisma.user.findUnique({
    where: { username },
  });

  if (!user) {
    return res.status(401).json({
      error: "Invalid credentials",
    });
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    return res.status(401).json({
      error: "Invalid credentials",
    });
  }

  const accessToken = jwt.sign(
    {
      sub: String(user.id),
      type: "access",
    },
    process.env.JWT_SECRET!,
    { expiresIn: "15m" },
  );

  const refreshToken = jwt.sign(
    {
      sub: String(user.id),
      jti: randomUUID(),
      type: "refresh",
    },
    process.env.JWT_SECRET!,
    { expiresIn: "7d" },
  );

  await prisma.$transaction(async (tx) => {
    await tx.refreshToken.deleteMany({
      where: {
        userId: user.id,
      },
    });

    await tx.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
  });

  return res.status(200).json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
    },
    accessToken,
    refreshToken,
  });
};

export const register = async (
  req: Request<{}, {}, RegisterInput>,
  res: Response,
) => {
  const { username, email, password, name } = req.body;

  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [{ username }, { email }],
    },
  });

  if (existingUser) {
    return res.status(409).json({
      error: "Username or email already taken",
    });
  }
  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      username,
      email,
      password: hashedPassword,
      name,
    },
  });

  const accessToken = jwt.sign(
    {
      sub: String(user.id),
      type: "access",
    },
    process.env.JWT_SECRET!,
    { expiresIn: "15m" },
  );

  const refreshToken = jwt.sign(
    {
      sub: String(user.id),
      jti: randomUUID(),
      type: "refresh",
    },
    process.env.JWT_SECRET!,
    { expiresIn: "7d" },
  );

  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId: user.id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  return res.status(201).json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
    },
    accessToken,
    refreshToken,
  });
};

export const refresh = async (
  req: Request<{}, {}, RefreshInput>,
  res: Response,
) => {
  const { refreshToken } = req.body;

  let payload: jwt.JwtPayload;

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET!);

    if (
      typeof decoded === "string" ||
      decoded.type !== "refresh" ||
      typeof decoded.sub !== "string" ||
      !/^[1-9]\d*$/.test(decoded.sub) ||
      typeof decoded.jti !== "string" ||
      !decoded.jti
    ) {
      return res.status(401).json({
        error: "Invalid refresh token payload",
      });
    }

    payload = decoded;
  } catch {
    return res.status(401).json({
      error: "Invalid or expired refresh token",
    });
  }

  const storedToken = await prisma.refreshToken.findUnique({
    where: { token: refreshToken },
  });

  if (!storedToken || storedToken.expiresAt < new Date()) {
    return res.status(401).json({
      error: "Invalid or expired refresh token",
    });
  }

  if (String(storedToken.userId) !== payload.sub) {
    return res.status(401).json({
      error: "Invalid refresh token",
    });
  }

  const newAccessToken = jwt.sign(
    {
      sub: String(storedToken.userId),
      type: "access",
    },
    process.env.JWT_SECRET!,
    { expiresIn: "15m" },
  );

  const newRefreshToken = jwt.sign(
    {
      sub: String(storedToken.userId),
      jti: randomUUID(),
      type: "refresh",
    },
    process.env.JWT_SECRET!,
    { expiresIn: "7d" },
  );

  const rotated = await prisma.$transaction(async (tx) => {
    const deleted = await tx.refreshToken.deleteMany({
      where: {
        id: storedToken.id,
        token: refreshToken,
      },
    });

    if (deleted.count !== 1) {
      return false;
    }

    await tx.refreshToken.create({
      data: {
        token: newRefreshToken,
        userId: storedToken.userId,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return true;
  });

  if (!rotated) {
    return res.status(401).json({
      error: "Invalid or already used refresh token",
    });
  }

  return res.status(200).json({
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  });
};

export const me = async (req: Request, res: Response) => {
  const userId = Number(req.user?.sub);

  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return res.status(401).json({
      error: "Invalid user",
    });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      email: true,
      name: true,
      createdAt: true,
    },
  });

  if (!user) {
    return res.status(401).json({
      error: "User not found",
    });
  }

  return res.status(200).json(user);
};

export const logout = async (req: Request, res: Response) => {
  const userId = Number(req.user?.sub);

  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return res.status(401).json({
      error: "Invalid user",
    });
  }

  await prisma.refreshToken.deleteMany({
    where: { userId },
  });

  return res.status(204).send();
};
