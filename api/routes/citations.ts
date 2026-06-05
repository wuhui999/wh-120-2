import { Router, Response } from 'express';
import db from '../db';
import authenticateToken, { AuthRequest, requireRole } from '../middleware/auth';
import type { Citation, CitationCreateRequest } from '../../shared/types';

const router = Router();

router.get('/chapter/:chapterId', authenticateToken, async (req: AuthRequest, res: Response<Citation[] | { error: string }>) => {
  try {
    const { chapterId } = req.params;

    const citations = await db('citations')
      .leftJoin('materials', 'citations.material_id', 'materials.id')
      .select(
        'citations.*',
        'materials.title as material_title',
        'materials.auth_scope as material_auth_scope',
        'materials.source as material_source'
      )
      .where('citations.chapter_id', chapterId)
      .orderBy('citations.created_at', 'desc');

    const result = citations.map((c: any) => ({
      id: c.id,
      chapterId: c.chapter_id,
      materialId: c.material_id,
      excerpt: c.excerpt,
      locationInChapter: c.location_in_chapter,
      createdBy: c.created_by,
      material: {
        id: c.material_id,
        title: c.material_title,
        authScope: c.material_auth_scope,
        source: c.material_source,
      },
      createdAt: c.created_at,
    }));

    res.json(result as Citation[]);
  } catch (error) {
    console.error('获取章节引用错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.post('/', authenticateToken, requireRole('compiler', 'admin'), async (req: AuthRequest<{}, {}, CitationCreateRequest>, res: Response<Citation | { error: string }>) => {
  try {
    const { chapterId, materialId, excerpt, locationInChapter } = req.body;

    if (!chapterId || !materialId || !excerpt) {
      return res.status(400).json({ error: '请填写完整的引用信息' });
    }

    const material = await db('materials').where('id', materialId).first();
    if (!material) {
      return res.status(404).json({ error: '资料不存在' });
    }

    if (material.auth_scope === 'limited' && req.user!.role !== 'admin' && req.user!.role !== 'compiler') {
      return res.status(403).json({ error: '该资料为受限资料，需要特殊授权才能引用' });
    }

    const [id] = await db('citations').insert({
      chapter_id: chapterId,
      material_id: materialId,
      excerpt,
      location_in_chapter: locationInChapter,
      created_by: req.user!.id,
    });

    const citation = await db('citations')
      .leftJoin('materials', 'citations.material_id', 'materials.id')
      .select(
        'citations.*',
        'materials.title as material_title',
        'materials.auth_scope as material_auth_scope',
        'materials.source as material_source'
      )
      .where('citations.id', id)
      .first();

    const c = citation as any;

    res.json({
      id: c.id,
      chapterId: c.chapter_id,
      materialId: c.material_id,
      excerpt: c.excerpt,
      locationInChapter: c.location_in_chapter,
      createdBy: c.created_by,
      material: {
        id: c.material_id,
        title: c.material_title,
        authScope: c.material_auth_scope,
        source: c.material_source,
      },
      createdAt: c.created_at,
    } as Citation);
  } catch (error) {
    console.error('创建引用错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.delete('/:id', authenticateToken, requireRole('compiler', 'admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const citation = await db('citations').where('id', id).first();
    if (!citation) {
      return res.status(404).json({ error: '引用不存在' });
    }

    if (citation.created_by !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ error: '您没有权限删除此引用' });
    }

    await db('citations').where('id', id).del();

    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除引用错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

export default router;
