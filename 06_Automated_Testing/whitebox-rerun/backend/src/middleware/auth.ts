import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import type { AuthTokenPayload } from '../modules/auth/auth.types';

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }

  const token = authHeader.slice('Bearer '.length);

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
    if (payload.isMember) {
      res.status(403).json({ message: 'Forbidden: Members cannot access staff resources' });
      return;
    }
    req.authUser = {
      id: Number(payload.sub),
      organizationId: payload.organizationId,
      email: payload.email,
      roleLabel: payload.roleLabel,
      branchId: payload.branchId ?? null,
      isMember: false,
    };
    next();
  } catch {
    res.status(401).json({ message: 'Unauthorized' });
  }
}

/** Accepts both staff and member tokens for routes either can call (e.g. change-password);
 * handlers check req.authUser.isMember to tell them apart. */
export function requireAnyAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }

  const token = authHeader.slice('Bearer '.length);

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
    req.authUser = {
      id: Number(payload.sub),
      organizationId: payload.organizationId,
      email: payload.email,
      roleLabel: payload.roleLabel,
      branchId: payload.branchId ?? null,
      isMember: payload.isMember === true,
    };
    next();
  } catch {
    res.status(401).json({ message: 'Unauthorized' });
  }
}

export function requireMemberAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }

  const token = authHeader.slice('Bearer '.length);

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
    if (!payload.isMember) {
      res.status(403).json({ message: 'Forbidden: Staff cannot access member resources' });
      return;
    }
    req.authUser = {
      id: Number(payload.sub),
      organizationId: payload.organizationId,
      email: payload.email,
      roleLabel: payload.roleLabel,
      branchId: null,
      isMember: true,
    };
    next();
  } catch {
    res.status(401).json({ message: 'Unauthorized' });
  }
}
