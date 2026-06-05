import { Router, Response } from 'express';
import db from '../db';
import authenticateToken, { AuthRequest, requireRole } from '../middleware/auth';
import type { Authorization, AuthCreateRequest } from '../../shared/types';

const router = Router();

router.get('/', authenticateToken, requireRole('compiler', 'expert', 'admin'), async (req: AuthRequest, res: Response<Authorization[] | { error: string }>) => {
  try {
    const { materialId, scope, expiring } = req.query;

    let query = db('authorizations')
      .leftJoin('materials', 'authorizations.material_id', 'materials.id')
      .leftJoin('users as granter', 'authorizations.granted_by', 'granter.id')
      .leftJoin('users as grantee', 'authorizations.granted_to', 'grantee.id')
      .select(
        'authorizations.*',
        'materials.title as material_title',
        'materials.contributor_id as material_contributor_id',
        db.raw('JSON_OBJECT("name", granter.name) as granter'),
        db.raw('JSON_OBJECT("name", grantee.name) as grantee')
      );

    if (materialId) {
      query = query.where('authorizations.material_id', materialId as string);
    }
    if (scope) {
      query = query.where('authorizations.scope', scope as string);
    }
    if (expiring === 'true') {
      const thirtyDaysLater = new Date();
      thirtyDaysLater.setDate(thirtyDaysLater.getDate() + 30);
      query = query.where('authorizations.expire_date', '<=', thirtyDaysLater.toISOString().split('T')[0]);
      query = query.whereNotNull('authorizations.expire_date');
    }

    const auths = await query.orderBy('authorizations.created_at', 'desc');

    const result = auths.map((a: any) => ({
      id: a.id,
      materialId: a.material_id,
      scope: a.scope,
      grantedBy: a.granted_by,
      grantedTo: a.granted_to,
      expireDate: a.expire_date,
      restrictions: a.restrictions,
      material: {
        id: a.material_id,
        title: a.material_title,
        contributorId: a.material_contributor_id,
      },
      granter: a.granter ? JSON.parse(a.granter) : undefined,
      grantee: a.grantee ? JSON.parse(a.grantee) : undefined,
      createdAt: a.created_at,
    }));

    res.json(result as Authorization[]);
  } catch (error) {
    console.error('获取授权列表错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.get('/:id', authenticateToken, requireRole('compiler', 'expert', 'admin'), async (req: AuthRequest, res: Response<Authorization | { error: string }>) => {
  try {
    const { id } = req.params;

    const auth = await db('authorizations')
      .leftJoin('materials', 'authorizations.material_id', 'materials.id')
      .leftJoin('users as granter', 'authorizations.granted_by', 'granter.id')
      .leftJoin('users as grantee', 'authorizations.granted_to', 'grantee.id')
      .select(
        'authorizations.*',
        'materials.title as material_title',
        'materials.contributor_id as material_contributor_id',
        db.raw('JSON_OBJECT("name", granter.name) as granter'),
        db.raw('JSON_OBJECT("name", grantee.name) as grantee')
      )
      .where('authorizations.id', id)
      .first();

    if (!auth) {
      return res.status(404).json({ error: '授权不存在' });
    }

    const a = auth as any;

    res.json({
      id: a.id,
      materialId: a.material_id,
      scope: a.scope,
      grantedBy: a.granted_by,
      grantedTo: a.granted_to,
      expireDate: a.expire_date,
      restrictions: a.restrictions,
      material: {
        id: a.material_id,
        title: a.material_title,
        contributorId: a.material_contributor_id,
      },
      granter: a.granter ? JSON.parse(a.granter) : undefined,
      grantee: a.grantee ? JSON.parse(a.grantee) : undefined,
      createdAt: a.created_at,
    } as Authorization);
  } catch (error) {
    console.error('获取授权详情错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.post('/', authenticateToken, requireRole('admin'), async (req: AuthRequest<{}, {}, AuthCreateRequest>, res: Response<Authorization | { error: string }>) => {
  try {
    const { materialId, scope, grantedTo, expireDate, restrictions } = req.body;

    if (!materialId || !scope || !restrictions) {
      return res.status(400).json({ error: '请填写完整的授权信息' });
    }

    const material = await db('materials').where('id', materialId).first();
    if (!material) {
      return res.status(404).json({ error: '资料不存在' });
    }

    const [id] = await db('authorizations').insert({
      material_id: materialId,
      scope,
      granted_by: req.user!.id,
      granted_to: grantedTo,
      expire_date: expireDate,
      restrictions,
    });

    await db('materials').where('id', materialId).update({
      auth_scope: scope,
      auth_expire_date: expireDate,
      updated_at: db.fn.now(),
    });

    const auth = await db('authorizations')
      .leftJoin('materials', 'authorizations.material_id', 'materials.id')
      .leftJoin('users as granter', 'authorizations.granted_by', 'granter.id')
      .leftJoin('users as grantee', 'authorizations.granted_to', 'grantee.id')
      .select(
        'authorizations.*',
        'materials.title as material_title',
        'materials.contributor_id as material_contributor_id',
        db.raw('JSON_OBJECT("name", granter.name) as granter'),
        db.raw('JSON_OBJECT("name", grantee.name) as grantee')
      )
      .where('authorizations.id', id)
      .first();

    const a = auth as any;

    res.json({
      id: a.id,
      materialId: a.material_id,
      scope: a.scope,
      grantedBy: a.granted_by,
      grantedTo: a.granted_to,
      expireDate: a.expire_date,
      restrictions: a.restrictions,
      material: {
        id: a.material_id,
        title: a.material_title,
        contributorId: a.material_contributor_id,
      },
      granter: a.granter ? JSON.parse(a.granter) : undefined,
      grantee: a.grantee ? JSON.parse(a.grantee) : undefined,
      createdAt: a.created_at,
    } as Authorization);
  } catch (error) {
    console.error('创建授权错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.put('/:id', authenticateToken, requireRole('admin'), async (req: AuthRequest, res: Response<Authorization | { error: string }>) => {
  try {
    const { id } = req.params;
    const { scope, grantedTo, expireDate, restrictions } = req.body;

    const auth = await db('authorizations').where('id', id).first();
    if (!auth) {
      return res.status(404).json({ error: '授权不存在' });
    }

    await db('authorizations').where('id', id).update({
      scope,
      granted_to: grantedTo,
      expire_date: expireDate,
      restrictions,
    });

    if (auth.material_id) {
      await db('materials').where('id', auth.material_id).update({
        auth_scope: scope,
        auth_expire_date: expireDate,
        updated_at: db.fn.now(),
      });
    }

    const updatedAuth = await db('authorizations')
      .leftJoin('materials', 'authorizations.material_id', 'materials.id')
      .leftJoin('users as granter', 'authorizations.granted_by', 'granter.id')
      .leftJoin('users as grantee', 'authorizations.granted_to', 'grantee.id')
      .select(
        'authorizations.*',
        'materials.title as material_title',
        'materials.contributor_id as material_contributor_id',
        db.raw('JSON_OBJECT("name", granter.name) as granter'),
        db.raw('JSON_OBJECT("name", grantee.name) as grantee')
      )
      .where('authorizations.id', id)
      .first();

    const a = updatedAuth as any;

    res.json({
      id: a.id,
      materialId: a.material_id,
      scope: a.scope,
      grantedBy: a.granted_by,
      grantedTo: a.granted_to,
      expireDate: a.expire_date,
      restrictions: a.restrictions,
      material: {
        id: a.material_id,
        title: a.material_title,
        contributorId: a.material_contributor_id,
      },
      granter: a.granter ? JSON.parse(a.granter) : undefined,
      grantee: a.grantee ? JSON.parse(a.grantee) : undefined,
      createdAt: a.created_at,
    } as Authorization);
  } catch (error) {
    console.error('更新授权错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

export default router;
