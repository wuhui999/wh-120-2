import { Router, Response } from 'express';
import db from '../db';
import authenticateToken, { AuthRequest, requireRole } from '../middleware/auth';
import type { Chapter, ChapterCreateRequest, ChapterUpdateRequest } from '../../shared/types';

const router = Router();

function buildChapterTree(chapters: any[]): Chapter[] {
  const map = new Map<number, any>();
  const roots: any[] = [];

  chapters.forEach((chapter) => {
    const ch = {
      id: chapter.id,
      title: chapter.title,
      content: chapter.content,
      parentId: chapter.parent_id,
      order: chapter.order_num,
      status: chapter.status,
      compilerId: chapter.compiler_id,
      currentVersionId: chapter.current_version_id,
      compiler: chapter.compiler ? JSON.parse(chapter.compiler) : undefined,
      createdAt: chapter.created_at,
      updatedAt: chapter.updated_at,
      children: [] as Chapter[],
    };
    map.set(chapter.id, ch);
  });

  chapters.forEach((chapter) => {
    const ch = map.get(chapter.id)!;
    if (chapter.parent_id && map.has(chapter.parent_id)) {
      map.get(chapter.parent_id)!.children.push(ch);
    } else {
      roots.push(ch);
    }
  });

  roots.sort((a, b) => a.order - b.order);
  function sortChildren(nodes: Chapter[]) {
    nodes.forEach((node) => {
      if (node.children && node.children.length > 0) {
        node.children.sort((a, b) => a.order - b.order);
        sortChildren(node.children);
      }
    });
  }
  sortChildren(roots);

  return roots;
}

router.get('/', authenticateToken, async (req: AuthRequest, res: Response<Chapter[] | { error: string }>) => {
  try {
    const chapters = await db('chapters')
      .leftJoin('users as compiler', 'chapters.compiler_id', 'compiler.id')
      .select(
        'chapters.*',
        db.raw('JSON_OBJECT("name", compiler.name) as compiler')
      )
      .orderBy('chapters.order_num', 'asc');

    const tree = buildChapterTree(chapters);
    res.json(tree as Chapter[]);
  } catch (error) {
    console.error('获取章节列表错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.get('/flat', authenticateToken, async (req: AuthRequest, res: Response<Chapter[] | { error: string }>) => {
  try {
    const { status } = req.query;

    let query = db('chapters')
      .leftJoin('users as compiler', 'chapters.compiler_id', 'compiler.id')
      .select(
        'chapters.*',
        db.raw('JSON_OBJECT("name", compiler.name) as compiler')
      );

    if (status) {
      query = query.where('chapters.status', status as string);
    }

    const chapters = await query.orderBy('chapters.order_num', 'asc');

    const result = chapters.map((ch: any) => ({
      id: ch.id,
      title: ch.title,
      content: ch.content,
      parentId: ch.parent_id,
      order: ch.order_num,
      status: ch.status,
      compilerId: ch.compiler_id,
      currentVersionId: ch.current_version_id,
      compiler: ch.compiler ? JSON.parse(ch.compiler) : undefined,
      createdAt: ch.created_at,
      updatedAt: ch.updated_at,
    }));

    res.json(result as Chapter[]);
  } catch (error) {
    console.error('获取章节列表错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.get('/:id', authenticateToken, async (req: AuthRequest, res: Response<Chapter | { error: string }>) => {
  try {
    const { id } = req.params;

    const chapter = await db('chapters')
      .leftJoin('users as compiler', 'chapters.compiler_id', 'compiler.id')
      .select(
        'chapters.*',
        db.raw('JSON_OBJECT("name", compiler.name) as compiler')
      )
      .where('chapters.id', id)
      .first();

    if (!chapter) {
      return res.status(404).json({ error: '章节不存在' });
    }

    const ch = chapter as any;

    res.json({
      id: ch.id,
      title: ch.title,
      content: ch.content,
      parentId: ch.parent_id,
      order: ch.order_num,
      status: ch.status,
      compilerId: ch.compiler_id,
      currentVersionId: ch.current_version_id,
      compiler: ch.compiler ? JSON.parse(ch.compiler) : undefined,
      createdAt: ch.created_at,
      updatedAt: ch.updated_at,
    } as Chapter);
  } catch (error) {
    console.error('获取章节详情错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.post('/', authenticateToken, requireRole('compiler', 'admin'), async (req: AuthRequest<{}, {}, ChapterCreateRequest>, res: Response<Chapter | { error: string }>) => {
  try {
    const { title, parentId, order } = req.body;

    if (!title) {
      return res.status(400).json({ error: '请填写章节标题' });
    }

    const maxOrder = await db('chapters').max('order_num as maxOrder').first();
    const nextOrder = order ?? ((maxOrder as any)?.maxOrder || 0) + 1;

    const [id] = await db('chapters').insert({
      title,
      parent_id: parentId,
      order_num: nextOrder,
      content: '',
      status: 'draft',
      compiler_id: req.user!.id,
    });

    const chapter = await db('chapters').where('id', id).first();
    const ch = chapter as any;

    res.json({
      id: ch.id,
      title: ch.title,
      content: ch.content,
      parentId: ch.parent_id,
      order: ch.order_num,
      status: ch.status,
      compilerId: ch.compiler_id,
      currentVersionId: ch.current_version_id,
      createdAt: ch.created_at,
      updatedAt: ch.updated_at,
      children: [],
    } as Chapter);
  } catch (error) {
    console.error('创建章节错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.put('/:id', authenticateToken, requireRole('compiler', 'admin'), async (req: AuthRequest<{ id: string }, {}, ChapterUpdateRequest>, res: Response<Chapter | { error: string }>) => {
  try {
    const { id } = req.params;
    const { title, content, parentId, order } = req.body;

    const chapter = await db('chapters').where('id', id).first();
    if (!chapter) {
      return res.status(404).json({ error: '章节不存在' });
    }

    if (chapter.compiler_id !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ error: '您没有权限修改此章节' });
    }

    await db('chapters').where('id', id).update({
      title,
      content,
      parent_id: parentId,
      order_num: order,
      updated_at: db.fn.now(),
    });

    const updatedChapter = await db('chapters').where('id', id).first();
    const ch = updatedChapter as any;

    res.json({
      id: ch.id,
      title: ch.title,
      content: ch.content,
      parentId: ch.parent_id,
      order: ch.order_num,
      status: ch.status,
      compilerId: ch.compiler_id,
      currentVersionId: ch.current_version_id,
      createdAt: ch.created_at,
      updatedAt: ch.updated_at,
    } as Chapter);
  } catch (error) {
    console.error('更新章节错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.patch('/:id/submit', authenticateToken, requireRole('compiler', 'admin'), async (req: AuthRequest, res: Response<Chapter | { error: string }>) => {
  try {
    const { id } = req.params;

    const chapter = await db('chapters').where('id', id).first();
    if (!chapter) {
      return res.status(404).json({ error: '章节不存在' });
    }

    if (chapter.compiler_id !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ error: '您没有权限提交此章节' });
    }

    await db('chapters').where('id', id).update({
      status: 'pending_review',
      updated_at: db.fn.now(),
    });

    const updatedChapter = await db('chapters').where('id', id).first();
    const ch = updatedChapter as any;

    res.json({
      id: ch.id,
      title: ch.title,
      content: ch.content,
      parentId: ch.parent_id,
      order: ch.order_num,
      status: ch.status,
      compilerId: ch.compiler_id,
      createdAt: ch.created_at,
      updatedAt: ch.updated_at,
    } as Chapter);
  } catch (error) {
    console.error('提交章节审稿错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.delete('/:id', authenticateToken, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const chapter = await db('chapters').where('id', id).first();
    if (!chapter) {
      return res.status(404).json({ error: '章节不存在' });
    }

    await db('chapters').where('id', id).del();

    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除章节错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

export default router;
