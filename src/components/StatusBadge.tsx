import React from 'react';
import { cn } from '../utils';
import {
  MaterialStatus,
  ChapterStatus,
  ReviewStatus,
} from '../../shared/types';
import {
  MaterialStatusLabels,
  MaterialStatusColors,
  ChapterStatusLabels,
  ChapterStatusColors,
  ReviewStatusLabels,
  ReviewStatusColors,
} from '../utils';

interface StatusBadgeProps {
  status: MaterialStatus | ChapterStatus | ReviewStatus;
  type?: 'material' | 'chapter' | 'review';
  className?: string;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, type = 'material', className }) => {
  const getLabel = () => {
    switch (type) {
      case 'chapter':
        return ChapterStatusLabels[status as ChapterStatus];
      case 'review':
        return ReviewStatusLabels[status as ReviewStatus];
      default:
        return MaterialStatusLabels[status as MaterialStatus];
    }
  };

  const getColor = () => {
    switch (type) {
      case 'chapter':
        return ChapterStatusColors[status as ChapterStatus];
      case 'review':
        return ReviewStatusColors[status as ReviewStatus];
      default:
        return MaterialStatusColors[status as MaterialStatus];
    }
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
        getColor(),
        className
      )}
    >
      {getLabel()}
    </span>
  );
};

export default StatusBadge;
