import { Router, Response } from 'express';
import db from '../db';
import authenticateToken, { AuthRequest } from '../middleware/auth';
import type { MaterialStatusHistory, MaterialStatus } from '../../shared/types';

const router = Router();

const mapStatusHistory = (row: Record<string, unknown>): MaterialStatusHistory => ({
  id: row.id,
  materialId: row.material_id,
  oldStatus: row.old_status,
  newStatus: row.new_status,
  operatorId: row.operator_id,
  comments: row.comments,
  operator: row.operator ? JSON.parse(row.operator) : undefined,
  createdAt: row.created_at,
});

router.get('/material/:materialId', authenticateToken, async (req: AuthRequest, res: Response<MaterialStatusHistory[] | { error: string }>) => {
  try {
    const { materialId } = req.params;

    const material = await db('materials').where('id', materialId).first();
    if (!material) {
      return res.status(404).json({ error: '资料不存在' });
    }

    if (material.contributor_id !== req.user!.id && 
        req.user!.role !== 'admin' && 
        req.user!.role !== 'compiler' &&
        req.user!.role !== 'expert') {
      return res.status(403).json({ error: '您没有权限查看此资料的历史记录' });
    }

    const historyRows = await db('material_status_history')
      .leftJoin('users as operator', 'material_status_history.operator_id', 'operator.id')
      .select(
        'material_status_history.*',
        db.raw('JSON_OBJECT("name", operator.name, "role", operator.role) as operator')
      )
      .where('material_status_history.material_id', materialId)
      .orderBy('material_status_history.created_at', 'desc');

    const history = historyRows.map(mapStatusHistory);
    res.json(history);
  } catch (error) {
    console.error('获取状态历史错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

router.get('/my', authenticateToken, async (req: AuthRequest, res: Response<MaterialStatusHistory[] | { error: string }>) => {
  try {
    const historyRows = await db('material_status_history')
      .leftJoin('users as operator', 'material_status_history.operator_id', 'operator.id')
      .leftJoin('materials', 'material_status_history.material_id', 'materials.id')
      .select(
        'material_status_history.*',
        db.raw('JSON_OBJECT("name", operator.name, "role", operator.role) as operator')
      )
      .where('materials.contributor_id', req.user!.id)
      .orderBy('material_status_history.created_at', 'desc');

    const history = historyRows.map(mapStatusHistory);
    res.json(history);
  } catch (error) {
    console.error('获取我的状态历史错误:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

export const createStatusHistory = async (
  materialId: number,
  oldStatus: MaterialStatus | undefined,
  newStatus: MaterialStatus,
  operatorId: number,
  comments?: string
): Promise<void> => {
  await db('material_status_history').insert({
    material_id: materialId,
    old_status: oldStatus,
    new_status: newStatus,
    operator_id: operatorId,
    comments: comments || null,
  });
};

export default router;
