import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { BoardCanvas } from '../components/Canvas/BoardCanvas';
import { Toolbar, type ToolType } from '../components/Toolbar';
import { ShareModal } from '../components/ShareModal';
import { useBoardSocket } from '../hooks/useBoardSocket';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import type { Board, CanvasObject } from '../types';
import { v4 as uuidv4 } from 'uuid';

// Случайный цвет для обводки объектов, которые редактирует другой пользователь
const getRandomColor = () => '#' + Math.floor(Math.random()*16777215).toString(16);

export const BoardPage = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  
  const [board, setBoard] = useState<Board | null>(null);
  const [objects, setObjects] = useState<CanvasObject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tool, setTool] = useState<ToolType>('select');
  const [focusedObjects, setFocusedObjects] = useState<Record<string, { username: string; color: string }>>({});
  // Запоминаем цвет каждого пользователя, чтобы он не менялся
  const userColorsRef = useRef<Record<string, string>>({});
  
  // Права на редактирование приходят от сервера при подключении
  const [canEdit, setCanEdit] = useState<boolean>(false);
  
  const [isShareOpen, setIsShareOpen] = useState(false);

  // Накопленные изменения — отправятся на сервер, когда пользователь отпустит объект
  const pendingChangesRef = useRef<Record<string, Partial<CanvasObject>>>({});

  const boardIdForSocket = board?.id;

  // 1. Загружаем доску по ссылке
  useEffect(() => {
    const fetchBoard = async () => {
      try {
        const res = await api.get(`/board/${id}`);
        setBoard(res.data);
      } catch (err: any) {
        console.error(err);
        if (err.response?.status === 403) {
            setError('Доступ к доске запрещен.');
        } else if (err.response?.status === 404) {
            setError('Доска не найдена.');
        } else {
            setError('Ошибка загрузки доски.');
        }
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchBoard();
  }, [id]);

  // 2. Подключаемся к доске в реальном времени
  const { send, lastMessage } = useBoardSocket(boardIdForSocket || null); 

  // 3. Обрабатываем входящие сообщения от сервера
  useEffect(() => {
    if (!lastMessage) return;

    const { type, data, user: msgUser } = lastMessage;

    switch (type) {
      case 'INITIAL_STATE':
        // Получили начальное состояние доски при подключении
        if (data.objects) {
          setObjects(data.objects);
        }
        // Сервер сообщил, можно ли нам редактировать
        if (typeof data.can_edit === 'boolean') {
          setCanEdit(data.can_edit);
        }
        break;
      case 'OBJECT_CREATED':
        setObjects(prev => {
          if (prev.find(o => o.id === data.id)) return prev;
          return [...prev, data];
        });
        break;
      case 'OBJECT_UPDATED':
        setObjects(prev => prev.map(o => o.id === data.id ? { ...o, ...data } : o));
        break;
      case 'OBJECT_DELETED':
        setObjects(prev => prev.filter(o => o.id !== data.id));
        break;
      case 'OBJECT_FOCUSED':
        if (data.id && msgUser) {
            if (!userColorsRef.current[msgUser]) {
             userColorsRef.current[msgUser] = getRandomColor();
           }
           setFocusedObjects(prev => ({
             ...prev,
             [data.id]: { username: msgUser, color: userColorsRef.current[msgUser] }
           }));
        }
        break;
      case 'OBJECT_UNFOCUSED':
        if (data.id) {
            setFocusedObjects(prev => {
                const next = { ...prev };
                delete next[data.id];
                return next;
            });
        }
        break;
      case 'OBJECT_DRAG_PREVIEW':
        // Другой пользователь двигает объект — обновляем его позицию у себя на экране
        if (data.id) {
          setObjects(prev => prev.map(o => o.id === data.id ? { ...o, x: data.x, y: data.y } : o));
        }
        break;
    }
  }, [lastMessage]);

  // Действия пользователя

  const handleSelect = (objId: string | null) => {
    if (selectedId && selectedId !== objId) {
        send('UNFOCUS', { id: selectedId });
    }
    setSelectedId(objId);
  };

  const handleFocus = (objId: string) => {
      send('FOCUS', { id: objId });
  };
  
  const handleUnfocus = (objId: string) => {
      // Когда пользователь отпустил объект — отправляем все накопленные изменения на сервер
      const pendingChanges = pendingChangesRef.current[objId];
      if (pendingChanges && Object.keys(pendingChanges).length > 0) {
        send('UPDATE_OBJECT', { id: objId, ...pendingChanges });
        delete pendingChangesRef.current[objId];
      }
      send('UNFOCUS', { id: objId });
  };

  // Обновляем объект локально (мгновенно) и копим изменения для отправки
  const handleChange = (objId: string, newAttrs: Partial<CanvasObject>) => {
     setObjects(prev => prev.map(o => o.id === objId ? { ...o, ...newAttrs } : o));
     
     pendingChangesRef.current[objId] = {
       ...pendingChangesRef.current[objId],
       ...newAttrs
     };
  };

  // Перетаскивание: обновляем локально + показываем другим пользователям движение
  const throttleTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const handleDragChange = (objId: string, newAttrs: Partial<CanvasObject>) => {
     setObjects(prev => prev.map(o => o.id === objId ? { ...o, ...newAttrs } : o));
     
     pendingChangesRef.current[objId] = {
       ...pendingChangesRef.current[objId],
       ...newAttrs
     };
     
     // Отправляем промежуточные координаты другим пользователям (не чаще 20 раз в секунду)
     if (!throttleTimers.current[objId]) {
       throttleTimers.current[objId] = setTimeout(() => {
         send('DRAG_PREVIEW', { id: objId, ...newAttrs });
       delete throttleTimers.current[objId];
        }, 50);
     }
  };

  const handleAddObject = (objData: Partial<CanvasObject>) => {
      if (!board) return;
      
      const newObj: CanvasObject = {
          id: uuidv4(),
          board_id: board.id,
          type: objData.type as any,
          x: objData.x || 0,
          y: objData.y || 0,
          width: objData.width,
          height: objData.height,
          rotation: objData.rotation || 0,
          content: objData.content,
          properties: objData.properties || {},
          z_index: objects.length
      };

       // Сразу добавляем объект на экран (не дожидаясь ответа сервера)
       setObjects(prev => [...prev, newObj]);
       // Отправляем на сервер для сохранения
       send('CREATE_OBJECT', newObj);
       
       // Выделяем новый объект
       setSelectedId(newObj.id);
      send('FOCUS', { id: newObj.id });
      
      setTool('select');
  };

  const handleDelete = () => {
      if (selectedId) {
          setObjects(prev => prev.filter(o => o.id !== selectedId));
           send('DELETE_OBJECT', { id: selectedId });
           delete pendingChangesRef.current[selectedId];
          setSelectedId(null);
      }
  };

  const handleShare = async (email: string, canEdit: boolean) => {
     if (!board) return;
     await api.post(`/boards/${board.id}/share`, { email, canEdit });
  };

  const handleTogglePublic = async (isPublic: boolean) => {
      if (!board) return;
      await api.put(`/boards/${board.id}`, { is_public: isPublic });
      setBoard(prev => prev ? { ...prev, is_public: isPublic } : null);
  };

  if (loading) return <div className="flex items-center justify-center min-h-screen">Загрузка доски...</div>;
  if (error) return <div className="flex items-center justify-center min-h-screen text-red-500">{error}</div>;
  if (!board) return null;

   // Показываем кнопку «Поделиться» только владельцу доски
   const isOwner = user?.id === board.owner_id;

  return (
    <div className="min-h-screen flex flex-col">
       <Toolbar 
         currentTool={tool} 
         setTool={setTool} 
         onDelete={handleDelete}
         onShare={() => setIsShareOpen(true)}
         canEdit={canEdit}
         hasSelection={!!selectedId}
         isOwner={isOwner}
       />
       
       <BoardCanvas
         objects={objects}
         selectedId={selectedId}
         focusedObjects={focusedObjects}
         onSelect={handleSelect}
         onChange={handleChange}
         onDragChange={handleDragChange}
         onFocus={handleFocus}
         onUnfocus={handleUnfocus}
         canEdit={canEdit}
         tool={tool}
         onAddObject={handleAddObject}
         currentUser={user?.username || null}
       />

       <ShareModal 
          isOpen={isShareOpen} 
          onClose={() => setIsShareOpen(false)}
          onShare={handleShare}
          onTogglePublic={handleTogglePublic}
          publicLink={`${window.location.origin}/board/${board.public_hash}`}
          isPublic={board.is_public}
        />
    </div>
  );
};
