import { Router, Response } from 'express';
import db from '../db';
import authenticateToken, { AuthRequest, requireRole } from '../middleware/auth';
import type { ReviewRecord, ReviewCreateRequest } from '../../shared/types';

const router = Router();

router.get('/', authenticateToken, requireRole('expert', 'admin'), async (req: AuthRequest, res: Response<ReviewRecord[] | { error: string }>) => {
  try {
    const { status, chapterId } = req.query;

    let query = db('review_records')
      .leftJoin('chapters', 'review_records.chapter_id', 'chapters.id')
      .leftJoin('users as reviewer', 'review_records.reviewer_id', 'reviewer.id')
      .select(
        'review_records.*',
        'chapters.title as chapter_title',
        db.raw('JSON_OBJECT("name", reviewer.name) as reviewer')
      );

    if (status) {
      query = query.where('review_records.status', status as string);
    }
    if (chapterId) {
      query = query.where('review_records.chapter_id', chapterId as string);
    }

    const reviews = await query.orderBy('review_records.created_at', 'desc');

    const result = reviews.map((r: any) => ({
      id: r.id,
      chapterId: r.chapter_id,
      reviewerId: r.reviewer_id,
      status: r.status,
      comments: r.comments,
      annotations: r.annotations ? JSON.parse(r.annotations) : [],
      reviewer: r.reviewer ? JSON.parse(r.reviewer) : undefined,
      createdAt: r.created_at,
      chapterTitle: r.chapter_title,
    }));

    res.json(result as ReviewRecord[]);
  } catch (error) {
    console.error('获取审稿列表错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.get('/chapter/:chapterId', authenticateToken, async (req: AuthRequest, res: Response<ReviewRecord[] | { error: string }>) => {
  try {
    const { chapterId } = req.params;

    const reviews = await db('review_records')
      .leftJoin('users as reviewer', 'review_records.reviewer_id', 'reviewer.id')
      .select(
        'review_records.*',
        db.raw('JSON_OBJECT("name", reviewer.name) as reviewer')
      )
      .where('review_records.chapter_id', chapterId)
      .orderBy('review_records.created_at', 'desc');

    const result = reviews.map((r: any) => ({
      id: r.id,
      chapterId: r.chapter_id,
      reviewerId: r.reviewer_id,
      status: r.status,
      comments: r.comments,
      annotations: r.annotations ? JSON.parse(r.annotations) : [],
      reviewer: r.reviewer ? JSON.parse(r.reviewer) : undefined,
      createdAt: r.created_at,
    }));

    res.json(result as ReviewRecord[]);
  } catch (error) {
    console.error('获取章节审稿记录错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.get('/:id', authenticateToken, requireRole('expert', 'admin'), async (req: AuthRequest, res: Response<ReviewRecord | { error: string }>) => {
  try {
    const { id } = req.params;

    const review = await db('review_records')
      .leftJoin('users as reviewer', 'review_records.reviewer_id', 'reviewer.id')
      .select(
        'review_records.*',
        db.raw('JSON_OBJECT("name", reviewer.name) as reviewer')
      )
      .where('review_records.id', id)
      .first();

    if (!review) {
      return res.status(404).json({ error: '审稿记录不存在' });
    }

    const r = review as any;

    res.json({
      id: r.id,
      chapterId: r.chapter_id,
      reviewerId: r.reviewer_id,
      status: r.status,
      comments: r.comments,
      annotations: r.annotations ? JSON.parse(r.annotations) : [],
      reviewer: r.reviewer ? JSON.parse(r.reviewer) : undefined,
      createdAt: r.created_at,
    } as ReviewRecord);
  } catch (error) {
    console.error('获取审稿详情错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.post('/', authenticateToken, requireRole('expert', 'admin'), async (req: AuthRequest<{}, {}, ReviewCreateRequest>, res: Response<ReviewRecord | { error: string }>) => {
  try {
    const { chapterId, status, comments, annotations } = req.body;

    if (!chapterId || !status || !comments) {
      return res.status(400).json({ error: '请填写完整的审稿信息，退回必须填写意见' });
    }

    const chapter = await db('chapters').where('id', chapterId).first();
    if (!chapter) {
      return res.status(404).json({ error: '章节不存在' });
    }

    const [id] = await db('review_records').insert({
      chapter_id: chapterId,
      reviewer_id: req.user!.id,
      status,
      comments,
      annotations: annotations ? JSON.stringify(annotations) : null,
    });

    if (status === 'approved') {
      const versions = await db('version_snapshots')
        .where('chapter_id', chapterId)
        .orderBy('created_at', 'desc');

      let versionNumber = '1.0';
      if (versions.length > 0) {
        const lastVersion = versions[0];
        const parts = lastVersion.version_number.split('.');
        if (parts.length >= 2) {
          const major = parseInt(parts[0]);
          const minor = parseInt(parts[1]) + 1;
          versionNumber = `${major}.${minor}`;
        }
      }

      const [versionId] = await db('version_snapshots').insert({
        chapter_id: chapterId,
        version_number: versionNumber,
        title: chapter.title,
        content: chapter.content,
        created_by: chapter.compiler_id,
        review_record_id: id,
        change_log: `审稿通过，版本发布 ${versionNumber}`,
      });

      await db('chapters').where('id', chapterId).update({
        status: 'published',
        current_version_id: versionId,
        updated_at: db.fn.now(),
      });
    } else if (status === 'rejected' || status === 'need_more') {
      await db('chapters').where('id', chapterId).update({
        status: 'draft',
        updated_at: db.fn.now(),
      });
    }

    const review = await db('review_records')
      .leftJoin('users as reviewer', 'review_records.reviewer_id', 'reviewer.id')
      .select(
        'review_records.*',
        db.raw('JSON_OBJECT("name", reviewer.name) as reviewer')
      )
      .where('review_records.id', id)
      .first();

    const r = review as any;

    res.json({
      id: r.id,
      chapterId: r.chapter_id,
      reviewerId: r.reviewer_id,
      status: r.status,
      comments: r.comments,
      annotations: r.annotations ? JSON.parse(r.annotations) : [],
      reviewer: r.reviewer ? JSON.parse(r.reviewer) : undefined,
      createdAt: r.created_at,
    } as ReviewRecord);
  } catch (error) {
    console.error('创建审稿记录错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

export default router;
