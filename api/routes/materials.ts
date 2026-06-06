import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import db from '../db';
import authenticateToken, { AuthRequest } from '../middleware/auth';
import { createStatusHistory } from './materialStatusHistory';
import type { Material, MaterialCreateRequest, MaterialStatus } from '../../shared/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

const router = Router();

router.get('/', authenticateToken, async (req: AuthRequest, res: Response<Material[] | { error: string }>) => {
  try {
    const { status, type, town, era, search, contributorId } = req.query;

    let query = db('materials')
      .leftJoin('users as contributor', 'materials.contributor_id', 'contributor.id')
      .select(
        'materials.*',
        db.raw('JSON_OBJECT("name", contributor.name) as contributor')
      );

    if (status) {
      query = query.where('materials.status', status as string);
    }
    if (type) {
      query = query.where('materials.type', type as string);
    }
    if (town) {
      query = query.where('materials.town', town as string);
    }
    if (era) {
      query = query.where('materials.era', 'like', `%${era}%`);
    }
    if (search) {
      query = query.whereRaw('(materials.title like ? or materials.description like ? or materials.source like ?)', [
        `%${search}%`,
        `%${search}%`,
        `%${search}%`,
      ]);
    }
    if (contributorId) {
      query = query.where('materials.contributor_id', contributorId as string);
    }

    const materials = await query.orderBy('materials.created_at', 'desc');

    const materialsWithAttachments = await Promise.all(
      materials.map(async (material) => {
        const attachments = await db('attachments').where('material_id', material.id);
        const mat = material as any;
        return {
          ...mat,
          contributor: JSON.parse(mat.contributor || '{}'),
          contributorId: mat.contributor_id,
          authScope: mat.auth_scope,
          authExpireDate: mat.auth_expire_date,
          createdAt: mat.created_at,
          updatedAt: mat.updated_at,
          attachments: attachments.map((a) => ({
            id: a.id,
            materialId: a.material_id,
            filename: a.filename,
            originalName: a.original_name,
            mimetype: a.mimetype,
            size: a.size,
            path: a.path,
          })),
        };
      })
    );

    const filteredMaterials = materialsWithAttachments.filter((m) => {
      if (m.authScope === 'restricted' && req.user?.role !== 'admin' && req.user?.role !== 'compiler') {
        return false;
      }
      return true;
    });

    res.json(filteredMaterials as Material[]);
  } catch (error) {
    console.error('获取资料列表错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.get('/:id', authenticateToken, async (req: AuthRequest, res: Response<Material | { error: string }>) => {
  try {
    const { id } = req.params;

    const material = await db('materials')
      .leftJoin('users as contributor', 'materials.contributor_id', 'contributor.id')
      .select(
        'materials.*',
        db.raw('JSON_OBJECT("name", contributor.name) as contributor')
      )
      .where('materials.id', id)
      .first();

    if (!material) {
      return res.status(404).json({ error: '资料不存在' });
    }

    const mat = material as any;

    if (mat.auth_scope === 'restricted' && req.user?.role !== 'admin' && req.user?.role !== 'compiler') {
      return res.status(403).json({ error: '该资料为受限资料，您没有权限查看' });
    }

    const attachments = await db('attachments').where('material_id', id);

    const result = {
      ...mat,
      contributor: JSON.parse(mat.contributor || '{}'),
      contributorId: mat.contributor_id,
      authScope: mat.auth_scope,
      authExpireDate: mat.auth_expire_date,
      createdAt: mat.created_at,
      updatedAt: mat.updated_at,
      attachments: attachments.map((a) => ({
        id: a.id,
        materialId: a.material_id,
        filename: a.filename,
        originalName: a.original_name,
        mimetype: a.mimetype,
        size: a.size,
        path: a.path,
      })),
    };

    res.json(result as Material);
  } catch (error) {
    console.error('获取资料详情错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.post('/', authenticateToken, upload.array('attachments'), async (req: AuthRequest<{}, {}, MaterialCreateRequest>, res: Response<Material | { error: string }>) => {
  try {
    const { title, type, era, location, town, source, description, authScope, authExpireDate, status, tags } = req.body;

    if (!title) {
      return res.status(400).json({ error: '请填写资料标题' });
    }

    if (status !== 'draft' && !type) {
      return res.status(400).json({ error: '请选择资料类型' });
    }

    const initialStatus = status || 'draft';
    const [id] = await db('materials').insert({
      title,
      type,
      era,
      location,
      town,
      source,
      description,
      tags,
      status: initialStatus,
      contributor_id: req.user!.id,
      auth_scope: authScope,
      auth_expire_date: authExpireDate,
    });

    await createStatusHistory(
      id,
      undefined,
      initialStatus,
      req.user!.id,
      initialStatus === 'draft' ? '创建草稿' : '提交审核'
    );

    if (req.files && Array.isArray(req.files)) {
      for (const file of req.files) {
        await db('attachments').insert({
          material_id: id,
          filename: file.filename,
          original_name: file.originalname,
          mimetype: file.mimetype,
          size: file.size,
          path: `/uploads/${file.filename}`,
        });
      }
    }

    const material = await db('materials').where('id', id).first();
    const attachments = await db('attachments').where('material_id', id);
    const mat = material as any;

    res.json({
      ...mat,
      contributorId: mat.contributor_id,
      authScope: mat.auth_scope,
      authExpireDate: mat.auth_expire_date,
      createdAt: mat.created_at,
      updatedAt: mat.updated_at,
      attachments: attachments.map((a) => ({
        id: a.id,
        materialId: a.material_id,
        filename: a.filename,
        originalName: a.original_name,
        mimetype: a.mimetype,
        size: a.size,
        path: a.path,
      })),
    } as Material);
  } catch (error) {
    console.error('创建资料错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.put('/:id', authenticateToken, async (req: AuthRequest, res: Response<Material | { error: string }>) => {
  try {
    const { id } = req.params;
    const { title, type, era, location, town, source, description, authScope, authExpireDate, status } = req.body;

    const material = await db('materials').where('id', id).first();
    if (!material) {
      return res.status(404).json({ error: '资料不存在' });
    }

    if (material.contributor_id !== req.user!.id && req.user!.role !== 'admin' && req.user!.role !== 'compiler') {
      return res.status(403).json({ error: '您没有权限修改此资料' });
    }

    const oldStatus = material.status as MaterialStatus;

    if (status && oldStatus !== status) {
      await createStatusHistory(
        id,
        oldStatus,
        status,
        req.user!.id,
        '更新资料信息'
      );
    }

    await db('materials').where('id', id).update({
      title,
      type,
      era,
      location,
      town,
      source,
      description,
      auth_scope: authScope,
      auth_expire_date: authExpireDate,
      status,
      updated_at: db.fn.now(),
    });

    const updatedMaterial = await db('materials').where('id', id).first();
    const attachments = await db('attachments').where('material_id', id);
    const mat = updatedMaterial as any;

    res.json({
      ...mat,
      contributorId: mat.contributor_id,
      authScope: mat.auth_scope,
      authExpireDate: mat.auth_expire_date,
      createdAt: mat.created_at,
      updatedAt: mat.updated_at,
      attachments: attachments.map((a) => ({
        id: a.id,
        materialId: a.material_id,
        filename: a.filename,
        originalName: a.original_name,
        mimetype: a.mimetype,
        size: a.size,
        path: a.path,
      })),
    } as Material);
  } catch (error) {
    console.error('更新资料错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.patch('/:id/status', authenticateToken, async (req: AuthRequest, res: Response<Material | { error: string }>) => {
  try {
    const { id } = req.params;
    const { status, comments } = req.body as { status: MaterialStatus; comments?: string };

    if (!status) {
      return res.status(400).json({ error: '请指定状态' });
    }

    const material = await db('materials').where('id', id).first();
    if (!material) {
      return res.status(404).json({ error: '资料不存在' });
    }

    const oldStatus = material.status as MaterialStatus;

    if (oldStatus !== status) {
      await createStatusHistory(
        id,
        oldStatus,
        status,
        req.user!.id,
        comments
      );
    }

    await db('materials').where('id', id).update({
      status,
      updated_at: db.fn.now(),
    });

    const updatedMaterial = await db('materials').where('id', id).first();
    const mat = updatedMaterial as any;

    res.json({
      ...mat,
      contributorId: mat.contributor_id,
      authScope: mat.auth_scope,
      authExpireDate: mat.auth_expire_date,
      createdAt: mat.created_at,
      updatedAt: mat.updated_at,
      attachments: [],
    } as Material);
  } catch (error) {
    console.error('更新资料状态错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.post('/:id/attachments', authenticateToken, upload.array('files'), async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const files = req.files as Express.Multer.File[];

    const material = await db('materials').where('id', id).first();
    if (!material) {
      return res.status(404).json({ error: '资料不存在' });
    }

    const attachments = await Promise.all(
      files.map(async (file) => {
        const [attId] = await db('attachments').insert({
          material_id: id,
          filename: file.filename,
          original_name: file.originalname,
          mimetype: file.mimetype,
          size: file.size,
          path: `/uploads/${file.filename}`,
        });
        return db('attachments').where('id', attId).first();
      })
    );

    res.json(attachments);
  } catch (error) {
    console.error('上传附件错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (req.user!.role !== 'admin') {
      return res.status(403).json({ error: '只有管理员可以删除资料' });
    }

    const material = await db('materials').where('id', id).first();
    if (!material) {
      return res.status(404).json({ error: '资料不存在' });
    }

    await db('materials').where('id', id).del();

    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除资料错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

export default router;
