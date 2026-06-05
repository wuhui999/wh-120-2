import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db';
import authenticateToken, { AuthRequest, requireRole } from '../middleware/auth';
import type { User, UserRole } from '../../shared/types';

const router = Router();

router.get('/', authenticateToken, requireRole('admin'), async (req: AuthRequest, res: Response<User[] | { error: string }>) => {
  try {
    const { role } = req.query;

    let query = db('users').select('id', 'username', 'name', 'role', 'email', 'phone', 'created_at');

    if (role) {
      query = query.where('role', role as string);
    }

    const users = await query.orderBy('created_at', 'desc');

    const result = users.map((u: any) => ({
      id: u.id,
      username: u.username,
      name: u.name,
      role: u.role,
      email: u.email,
      phone: u.phone,
      createdAt: u.created_at,
    }));

    res.json(result as User[]);
  } catch (error) {
    console.error('获取用户列表错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.get('/me', authenticateToken, async (req: AuthRequest, res: Response<User | { error: string }>) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: '未登录' });
    }
    res.json(req.user);
  } catch (error) {
    console.error('获取当前用户错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.post('/', authenticateToken, requireRole('admin'), async (req: AuthRequest, res: Response<User | { error: string }>) => {
  try {
    const { username, password, name, role, email, phone } = req.body;

    if (!username || !password || !name || !role) {
      return res.status(400).json({ error: '请填写完整的用户信息' });
    }

    const existingUser = await db('users').where('username', username).first();
    if (existingUser) {
      return res.status(400).json({ error: '用户名已存在' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [id] = await db('users').insert({
      username,
      password_hash: passwordHash,
      name,
      role,
      email,
      phone,
    });

    const user = await db('users')
      .select('id', 'username', 'name', 'role', 'email', 'phone', 'created_at')
      .where('id', id)
      .first();

    const u = user as any;

    res.json({
      id: u.id,
      username: u.username,
      name: u.name,
      role: u.role,
      email: u.email,
      phone: u.phone,
      createdAt: u.created_at,
    } as User);
  } catch (error) {
    console.error('创建用户错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.put('/:id', authenticateToken, requireRole('admin'), async (req: AuthRequest, res: Response<User | { error: string }>) => {
  try {
    const { id } = req.params;
    const { name, role, email, phone, password } = req.body;

    const user = await db('users').where('id', id).first();
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    const updateData: any = {
      name,
      role,
      email,
      phone,
    };

    if (password) {
      updateData.password_hash = await bcrypt.hash(password, 10);
    }

    await db('users').where('id', id).update(updateData);

    const updatedUser = await db('users')
      .select('id', 'username', 'name', 'role', 'email', 'phone', 'created_at')
      .where('id', id)
      .first();

    const u = updatedUser as any;

    res.json({
      id: u.id,
      username: u.username,
      name: u.name,
      role: u.role,
      email: u.email,
      phone: u.phone,
      createdAt: u.created_at,
    } as User);
  } catch (error) {
    console.error('更新用户错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.patch('/:id/role', authenticateToken, requireRole('admin'), async (req: AuthRequest, res: Response<User | { error: string }>) => {
  try {
    const { id } = req.params;
    const { role } = req.body as { role: UserRole };

    if (!role) {
      return res.status(400).json({ error: '请指定角色' });
    }

    const user = await db('users').where('id', id).first();
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    await db('users').where('id', id).update({
      role,
    });

    const updatedUser = await db('users')
      .select('id', 'username', 'name', 'role', 'email', 'phone', 'created_at')
      .where('id', id)
      .first();

    const u = updatedUser as any;

    res.json({
      id: u.id,
      username: u.username,
      name: u.name,
      role: u.role,
      email: u.email,
      phone: u.phone,
      createdAt: u.created_at,
    } as User);
  } catch (error) {
    console.error('修改用户角色错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.delete('/:id', authenticateToken, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (parseInt(id) === 1) {
      return res.status(400).json({ error: '不能删除系统管理员账号' });
    }

    const user = await db('users').where('id', id).first();
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    await db('users').where('id', id).del();

    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除用户错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

export default router;
