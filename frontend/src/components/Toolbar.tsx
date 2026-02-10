import React from 'react';
import { 
  Type, 
  ImageIcon, 
  Square, 
  Circle as CircleIcon, 
  Minus, 
  MousePointer2,
  Trash2,
  Share2,
  Home
} from 'lucide-react';
import { Button } from './UI';
import { useNavigate } from 'react-router-dom';

export type ToolType = 'select' | 'text' | 'image' | 'rect' | 'circle' | 'line';

interface ToolbarProps {
  currentTool: ToolType;
  setTool: (tool: ToolType) => void;
  onDelete: () => void;
  onShare: () => void;
  canEdit: boolean;
  hasSelection: boolean;
  isOwner: boolean;
}

export const Toolbar: React.FC<ToolbarProps> = ({ 
  currentTool, 
  setTool, 
  onDelete, 
  onShare,
  canEdit,
  hasSelection,
  isOwner
}) => {
  const navigate = useNavigate();

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 bg-white shadow-lg rounded-xl p-2 flex items-center space-x-2 border border-gray-200 z-50">
       <Button variant="ghost" size="sm" onClick={() => navigate('/')} title="Вернуться в дашборд">
          <Home className="h-5 w-5" />
       </Button>
       
       <div className="w-px h-6 bg-gray-200 mx-1" />

       <Button 
         variant={currentTool === 'select' ? 'primary' : 'ghost'} 
         size="sm"
         onClick={() => setTool('select')}
         title="Выбор (V)"
       >
         <MousePointer2 className="h-5 w-5" />
       </Button>

       {canEdit && (
         <>
           <Button 
             variant={currentTool === 'text' ? 'primary' : 'ghost'} 
             size="sm"
             onClick={() => setTool('text')}
             title="Текст"
           >
             <Type className="h-5 w-5" />
           </Button>
           
           <Button 
             variant={currentTool === 'image' ? 'primary' : 'ghost'} 
             size="sm"
             onClick={() => setTool('image')}
             title="Изображение"
           >
             <ImageIcon className="h-5 w-5" />
           </Button>

           <Button 
             variant={currentTool === 'rect' ? 'primary' : 'ghost'} 
             size="sm"
             onClick={() => setTool('rect')}
             title="Прямоугольник"
           >
             <Square className="h-5 w-5" />
           </Button>

           <Button 
             variant={currentTool === 'circle' ? 'primary' : 'ghost'} 
             size="sm"
             onClick={() => setTool('circle')}
             title="Круг"
           >
             <CircleIcon className="h-5 w-5" />
           </Button>

           <Button 
             variant={currentTool === 'line' ? 'primary' : 'ghost'} 
             size="sm"
             onClick={() => setTool('line')}
             title="Линия"
           >
             <Minus className="h-5 w-5" />
           </Button>

           <div className="w-px h-6 bg-gray-200 mx-1" />

           <Button 
             variant="ghost"
             size="sm"
             onClick={onDelete}
             disabled={!hasSelection}
             className="text-red-500 hover:text-red-600 hover:bg-red-50"
             title="Удалить выбранное (Del)"
           >
             <Trash2 className="h-5 w-5" />
           </Button>
         </>
       )}

       <div className="w-px h-6 bg-gray-200 mx-1" />

       {isOwner && (
         <Button 
           variant="secondary"
           size="sm"
           onClick={onShare}
           title="Поделиться"
         >
           <Share2 className="h-4 w-4 mr-2" />
           Поделиться
         </Button>
       )}
    </div>
  );
};
