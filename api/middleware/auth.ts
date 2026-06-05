import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import db from '../db';
import type { User, UserRole } from '../../shared/types';

const JWT_SECRET = process.env.JWT_SECRET || 'local-chronicles-secret-key-2024';

export interface AuthRequest<
  P = Record<string, any>,
  ResBody = any,
  ReqBody = any,
  ReqQuery = Record<string, any>
> extends Request<P, ResBody, ReqBody, ReqQuery> {
  user?: User & { role: UserRole };
}

export function authenticateToken(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: '未提供认证令牌' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: number };
    db('users')
      .where('id', decoded.userId)
      .first()
      .then((user) => {
        if (!user) {
          return res.status(401).json({ error: '用户不存在' });
        }
        req.user = {
          id: user.id,
          username: user.username,
          name: user.name,
          role: user.role as UserRole,
          email: user.email,
          phone: user.phone,
          createdAt: user.created_at,
        };
        next();
      })
      .catch(() => {
        res.status(500).json({ error: '数据库错误' });
      });
  } catch {
    return res.status(403).json({ error: '认证令牌无效' });
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: '未登录' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: '权限不足' });
    }
    next();
  };
}

export function generateToken(userId: number): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
}

export default authenticateToken;
