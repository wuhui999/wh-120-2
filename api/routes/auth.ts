import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db';
import { generateToken } from '../middleware/auth';
import type { LoginRequest, RegisterRequest, LoginResponse } from '../../shared/types';

const router = Router();

router.post('/login', async (req: Request<{}, {}, LoginRequest>, res: Response<LoginResponse | { error: string }>) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ success: false, error: '用户名和密码不能为空' });
    }

    const user = await db('users').where('username', username).first();
    if (!user) {
      return res.status(401).json({ success: false, error: '用户名或密码错误' });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ success: false, error: '用户名或密码错误' });
    }

    const token = generateToken(user.id);

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          name: user.name,
          role: user.role,
          email: user.email,
          phone: user.phone,
          status: user.status,
          createdAt: user.created_at ? new Date(user.created_at).toISOString() : null,
          updatedAt: user.updated_at ? new Date(user.updated_at).toISOString() : null,
        },
      },
    });
  } catch (error) {
    console.error('登录错误:', error);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

router.post('/register', async (req: Request<{}, {}, RegisterRequest>, res: Response<LoginResponse | { error: string }>) => {
  try {
    const { username, password, name, email, phone } = req.body;

    if (!username || !password || !name || !email) {
      return res.status(400).json({ success: false, error: '请填写完整信息' });
    }

    const existingUser = await db('users').where('username', username).first();
    if (existingUser) {
      return res.status(400).json({ success: false, error: '用户名已存在' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [userId] = await db('users').insert({
      username,
      password_hash: passwordHash,
      name,
      email,
      phone,
      role: 'contributor',
    });

    const user = await db('users').where('id', userId).first();
    const token = generateToken(userId);

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          name: user.name,
          role: user.role,
          email: user.email,
          phone: user.phone,
          status: user.status,
          createdAt: user.created_at ? new Date(user.created_at).toISOString() : null,
          updatedAt: user.updated_at ? new Date(user.updated_at).toISOString() : null,
        },
      },
    });
  } catch (error) {
    console.error('注册错误:', error);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

export default router;
