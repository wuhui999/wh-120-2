import { cn } from '../utils';
import { BookOpen } from 'lucide-react';

interface EmptyProps {
  message?: string;
  className?: string;
}

export default function Empty({ message = '暂无数据', className }: EmptyProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-16', className)}>
      <div className="w-16 h-16 rounded-full bg-[#FBF5E6] flex items-center justify-center mb-4">
        <BookOpen className="w-8 h-8 text-[#B23A48] opacity-60" />
      </div>
      <p className="text-gray-500">{message}</p>
    </div>
  );
}
