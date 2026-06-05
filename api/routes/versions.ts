import { Router, Response } from 'express';
import db from '../db';
import authenticateToken, { AuthRequest, requireRole } from '../middleware/auth';
import type { VersionSnapshot } from '../../shared/types';

const router = Router();

function computeDiff(oldText: string, newText: string): { added: number; removed: number; changes: Array<{ type: 'added' | 'removed' | 'unchanged'; content: string }> } {
  const oldWords = oldText.split(/(\s+|<[^>]+>)/);
  const newWords = newText.split(/(\s+|<[^>]+>)/);

  const changes: Array<{ type: 'added' | 'removed' | 'unchanged'; content: string }> = [];
  let added = 0;
  let removed = 0;

  let i = 0;
  let j = 0;

  while (i < oldWords.length || j < newWords.length) {
    if (i >= oldWords.length) {
      changes.push({ type: 'added', content: newWords[j] });
      added += newWords[j].replace(/<[^>]+>/g, '').length;
      j++;
    } else if (j >= newWords.length) {
      changes.push({ type: 'removed', content: oldWords[i] });
      removed += oldWords[i].replace(/<[^>]+>/g, '').length;
      i++;
    } else if (oldWords[i] === newWords[j]) {
      changes.push({ type: 'unchanged', content: oldWords[i] });
      i++;
      j++;
    } else {
      let foundMatch = false;
      for (let k = 1; k <= 5 && i + k < oldWords.length; k++) {
        for (let l = 1; l <= 5 && j + l < newWords.length; l++) {
          if (oldWords[i + k] === newWords[j + l]) {
            for (let m = 0; m < k; m++) {
              changes.push({ type: 'removed', content: oldWords[i + m] });
              removed += oldWords[i + m].replace(/<[^>]+>/g, '').length;
            }
            for (let n = 0; n < l; n++) {
              changes.push({ type: 'added', content: newWords[j + n] });
              added += newWords[j + n].replace(/<[^>]+>/g, '').length;
            }
            i += k;
            j += l;
            foundMatch = true;
            break;
          }
        }
        if (foundMatch) break;
      }
      if (!foundMatch) {
        changes.push({ type: 'removed', content: oldWords[i] });
        changes.push({ type: 'added', content: newWords[j] });
        removed += oldWords[i].replace(/<[^>]+>/g, '').length;
        added += newWords[j].replace(/<[^>]+>/g, '').length;
        i++;
        j++;
      }
    }
  }

  return { added, removed, changes };
}

router.get('/chapter/:chapterId', authenticateToken, async (req: AuthRequest, res: Response<VersionSnapshot[] | { error: string }>) => {
  try {
    const { chapterId } = req.params;

    const versions = await db('version_snapshots')
      .leftJoin('users as creator', 'version_snapshots.created_by', 'creator.id')
      .leftJoin('review_records', 'version_snapshots.review_record_id', 'review_records.id')
      .leftJoin('users as reviewer', 'review_records.reviewer_id', 'reviewer.id')
      .select(
        'version_snapshots.*',
        db.raw('JSON_OBJECT("name", creator.name) as creator'),
        db.raw('JSON_OBJECT("id", review_records.id, "status", review_records.status, "comments", review_records.comments, "reviewer", JSON_OBJECT("name", reviewer.name)) as review')
      )
      .where('version_snapshots.chapter_id', chapterId)
      .orderBy('version_snapshots.created_at', 'desc');

    const result = versions.map((v: any) => ({
      id: v.id,
      chapterId: v.chapter_id,
      versionNumber: v.version_number,
      title: v.title,
      content: v.content,
      createdBy: v.created_by,
      reviewRecordId: v.review_record_id,
      changeLog: v.change_log,
      creator: v.creator ? JSON.parse(v.creator) : undefined,
      review: v.review ? {
        ...JSON.parse(v.review),
        reviewer: v.review ? JSON.parse(v.review).reviewer : undefined,
      } : undefined,
      createdAt: v.created_at,
    }));

    res.json(result as VersionSnapshot[]);
  } catch (error) {
    console.error('获取版本列表错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.get('/:id', authenticateToken, async (req: AuthRequest, res: Response<VersionSnapshot | { error: string }>) => {
  try {
    const { id } = req.params;

    const version = await db('version_snapshots')
      .leftJoin('users as creator', 'version_snapshots.created_by', 'creator.id')
      .leftJoin('review_records', 'version_snapshots.review_record_id', 'review_records.id')
      .leftJoin('users as reviewer', 'review_records.reviewer_id', 'reviewer.id')
      .select(
        'version_snapshots.*',
        db.raw('JSON_OBJECT("name", creator.name) as creator'),
        db.raw('JSON_OBJECT("id", review_records.id, "status", review_records.status, "comments", review_records.comments, "reviewer", JSON_OBJECT("name", reviewer.name)) as review')
      )
      .where('version_snapshots.id', id)
      .first();

    if (!version) {
      return res.status(404).json({ error: '版本不存在' });
    }

    const v = version as any;

    res.json({
      id: v.id,
      chapterId: v.chapter_id,
      versionNumber: v.version_number,
      title: v.title,
      content: v.content,
      createdBy: v.created_by,
      reviewRecordId: v.review_record_id,
      changeLog: v.change_log,
      creator: v.creator ? JSON.parse(v.creator) : undefined,
      review: v.review ? {
        ...JSON.parse(v.review),
        reviewer: v.review ? JSON.parse(v.review).reviewer : undefined,
      } : undefined,
      createdAt: v.created_at,
    } as VersionSnapshot);
  } catch (error) {
    console.error('获取版本详情错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.get('/compare', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { oldVersionId, newVersionId } = req.query;

    if (!oldVersionId || !newVersionId) {
      return res.status(400).json({ error: '请指定要对比的两个版本' });
    }

    const oldVersion = await db('version_snapshots').where('id', oldVersionId).first();
    const newVersion = await db('version_snapshots').where('id', newVersionId).first();

    if (!oldVersion || !newVersion) {
      return res.status(404).json({ error: '版本不存在' });
    }

    const oldText = oldVersion.content || '';
    const newText = newVersion.content || '';

    const diff = computeDiff(oldText, newText);

    res.json({
      oldVersion: {
        id: oldVersion.id,
        versionNumber: oldVersion.version_number,
        title: oldVersion.title,
        createdAt: oldVersion.created_at,
      },
      newVersion: {
        id: newVersion.id,
        versionNumber: newVersion.version_number,
        title: newVersion.title,
        createdAt: newVersion.created_at,
      },
      stats: {
        added: diff.added,
        removed: diff.removed,
        total: diff.added + diff.removed,
      },
      diff: diff.changes,
    });
  } catch (error) {
    console.error('版本对比错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.post('/chapter/:chapterId/publish', authenticateToken, requireRole('expert', 'admin'), async (req: AuthRequest, res: Response<VersionSnapshot | { error: string }>) => {
  try {
    const { chapterId } = req.params;
    const { changeLog } = req.body;

    const chapter = await db('chapters').where('id', chapterId).first();
    if (!chapter) {
      return res.status(404).json({ error: '章节不存在' });
    }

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

    const [id] = await db('version_snapshots').insert({
      chapter_id: chapterId,
      version_number: versionNumber,
      title: chapter.title,
      content: chapter.content,
      created_by: chapter.compiler_id,
      change_log: changeLog || `手动发布版本 ${versionNumber}`,
    });

    await db('chapters').where('id', chapterId).update({
      status: 'published',
      current_version_id: id,
      updated_at: db.fn.now(),
    });

    const version = await db('version_snapshots')
      .leftJoin('users as creator', 'version_snapshots.created_by', 'creator.id')
      .select(
        'version_snapshots.*',
        db.raw('JSON_OBJECT("name", creator.name) as creator')
      )
      .where('version_snapshots.id', id)
      .first();

    const v = version as any;

    res.json({
      id: v.id,
      chapterId: v.chapter_id,
      versionNumber: v.version_number,
      title: v.title,
      content: v.content,
      createdBy: v.created_by,
      changeLog: v.change_log,
      creator: v.creator ? JSON.parse(v.creator) : undefined,
      createdAt: v.created_at,
    } as VersionSnapshot);
  } catch (error) {
    console.error('发布版本错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

export default router;
