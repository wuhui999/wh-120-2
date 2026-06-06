import React from 'react';
import {
  FileText,
  Send,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  BookOpen,
  Edit3,
  User,
  Calendar,
  ArrowRight,
} from 'lucide-react';
import { cn, formatDateTime } from '../utils';
import type { MaterialStatusHistory } from '../../shared/types';
import { MaterialStatusLabels, UserRoleLabels } from '../../shared/types';

interface StatusTimelineProps {
  history: MaterialStatusHistory[];
  loading?: boolean;
  className?: string;
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'draft':
      return <Edit3 className="w-4 h-4" />;
    case 'pending_review':
      return <Send className="w-4 h-4" />;
    case 'pending_compile':
      return <Clock className="w-4 h-4" />;
    case 'adopted':
      return <CheckCircle className="w-4 h-4" />;
    case 'rejected':
      return <XCircle className="w-4 h-4" />;
    case 'restricted':
      return <AlertTriangle className="w-4 h-4" />;
    default:
      return <FileText className="w-4 h-4" />;
  }
};

const getStatusIconBg = (status: string) => {
  switch (status) {
    case 'draft':
      return 'bg-gray-100 text-gray-600';
    case 'pending_review':
      return 'bg-yellow-100 text-yellow-700';
    case 'pending_compile':
      return 'bg-blue-100 text-blue-700';
    case 'adopted':
      return 'bg-green-100 text-green-700';
    case 'rejected':
      return 'bg-red-100 text-red-700';
    case 'restricted':
      return 'bg-purple-100 text-purple-700';
    default:
      return 'bg-gray-100 text-gray-600';
  }
};

const StatusTimeline: React.FC<StatusTimelineProps> = ({ history, loading, className }) => {
  if (loading) {
    return (
      <div className={cn('flex justify-center items-center py-8', className)}>
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#B23A48]"></div>
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className={cn('text-center py-8 text-gray-500', className)}>
        <BookOpen className="w-12 h-12 mx-auto mb-3 text-gray-300" />
        <p>暂无操作历史记录</p>
      </div>
    );
  }

  return (
    <div className={cn('relative', className)}>
      <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-[#D4C5A9]"></div>
      
      <div className="space-y-6">
        {history.map((item, index) => (
          <div key={item.id} className="relative pl-14">
            <div
              className={cn(
                'absolute left-0 w-10 h-10 rounded-full flex items-center justify-center border-2 border-white shadow-sm',
                getStatusIconBg(item.newStatus)
              )}
            >
              {getStatusIcon(item.newStatus)}
            </div>

            <div className="bg-[#FBF5E6] rounded-lg border border-[#D4C5A9] p-4">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center space-x-2">
                  {item.oldStatus && (
                    <>
                      <span className="text-sm text-gray-500">
                        {MaterialStatusLabels[item.oldStatus]}
                      </span>
                      <ArrowRight className="w-4 h-4 text-gray-400" />
                    </>
                  )}
                  <span className="font-medium text-[#2C1810]">
                    {MaterialStatusLabels[item.newStatus]}
                  </span>
                </div>
                <span className="text-xs text-gray-500 flex items-center">
                  <Calendar className="w-3 h-3 mr-1" />
                  {formatDateTime(item.createdAt)}
                </span>
              </div>

              {item.comments && (
                <p className="text-sm text-gray-600 mb-3 bg-white rounded px-3 py-2 border border-[#E8DDC9]">
                  {item.comments}
                </p>
              )}

              <div className="flex items-center text-xs text-gray-500">
                <User className="w-3.5 h-3.5 mr-1.5 text-[#B23A48]" />
                <span>
                  {item.operator?.name || '系统'}
                  {item.operator?.role && (
                    <span className="text-gray-400 ml-1">
                      ({UserRoleLabels[item.operator.role]})
                    </span>
                  )}
                </span>
              </div>
            </div>

            {index < history.length - 1 && (
              <div className="absolute left-5 top-10 w-0.5 h-6 bg-[#D4C5A9]"></div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default StatusTimeline;
