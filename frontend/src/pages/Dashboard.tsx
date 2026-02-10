import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Input, Card } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import type { Board } from '../types';
import { Plus, Heart, Globe, Users, LogOut, Layout } from 'lucide-react';

export const Dashboard = () => {
  const { user, logout } = useAuth();
  const [myBoards, setMyBoards] = useState<Board[]>([]);
  const [publicBoards, setPublicBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'my' | 'public'>('public'); 
  const [sortBy, setSortBy] = useState<'likes' | 'date'>('likes'); 
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const navigate = useNavigate();

  const [newBoardTitle, setNewBoardTitle] = useState('');
  const [newBoardDesc, setNewBoardDesc] = useState('');
  const [newBoardPublic, setNewBoardPublic] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (user) {
        const myRes = await api.get('/boards/');
        setMyBoards(myRes.data);
      }
      
      const publicRes = await api.get('/boards/public');
      setPublicBoards(publicRes.data);
    } catch (error) {
      console.error("Не удалось загрузить доски", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user, activeTab]);

  const handleCreateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/boards/', {
        title: newBoardTitle,
        description: newBoardDesc,
        is_public: newBoardPublic
      });
      setIsCreateModalOpen(false);
      // Переходим на новую доску
      navigate(`/board/${res.data.public_hash}`);
    } catch (error) {
      console.error("Не удалось создать доску", error);
    }
  };

  const handleLike = async (e: React.MouseEvent, boardId: number) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const response = await api.post(`/boards/${boardId}/like`);
      const { liked } = response.data;
      setPublicBoards(prev => prev.map(b => {
        if (b.id === boardId) {
          return { 
            ...b, 
            likes_count: liked ? b.likes_count + 1 : b.likes_count - 1,
            is_liked: liked
          };
        }
        return b;
      }));
    } catch (error) {
      console.error("Не удалось поставить лайк", error);
    }
  };

  const sortedPublicBoards = [...publicBoards].sort((a, b) => {
    if (sortBy === 'likes') {
      return b.likes_count - a.likes_count;
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <Layout className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold text-gray-900">KCPT Board</span>
          </div>
          <div className="flex items-center space-x-4">
            {user ? (
               <>
                <span className="text-sm text-gray-600">Привет, <b>{user.username}</b></span>
                <Button variant="ghost" size="sm" onClick={logout} title="Выйти">
                  <LogOut className="h-5 w-5" />
                </Button>
               </>
            ) : (
                <Link to="/login">
                  <Button variant="primary" size="sm">Войти</Button>
                </Link>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div className="bg-white p-1 rounded-lg border shadow-sm inline-flex">
             <button
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'public' ? 'bg-primary text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'}`}
                onClick={() => setActiveTab('public')}
             >
                <Globe className="h-4 w-4 inline mr-2" />
                Публичная галерея
             </button>
             {user && (
                <button
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'my' ? 'bg-primary text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'}`}
                    onClick={() => setActiveTab('my')}
                >
                    <Users className="h-4 w-4 inline mr-2" />
                    Мои доски
                </button>
             )}
          </div>

          {activeTab === 'public' && (
            <div className="flex items-center space-x-2 bg-white p-1 rounded-lg border shadow-sm">
              <span className="px-2 text-xs text-gray-500 font-medium uppercase">Сортировка:</span>
              <button
                onClick={() => setSortBy('likes')}
                className={`px-3 py-1 text-sm rounded transition-colors ${sortBy === 'likes' ? 'bg-red-50 text-red-600 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}
              >
                По лайкам
              </button>
              <button
                onClick={() => setSortBy('date')}
                className={`px-3 py-1 text-sm rounded transition-colors ${sortBy === 'date' ? 'bg-blue-50 text-blue-600 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}
              >
                По дате
              </button>
            </div>
          )}

          {user && (
            <Button onClick={() => setIsCreateModalOpen(true)}>
                <Plus className="h-5 w-5 mr-2" />
                Новая доска
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
             <div className="col-span-full text-center py-12 text-gray-500">Загрузка досок...</div>
          ) : activeTab === 'public' ? (
             sortedPublicBoards.length === 0 ? (
                <div className="col-span-full text-center py-12 text-gray-500">Публичных досок не найдено.</div>
             ) : (
                sortedPublicBoards.map(board => (
                    <Link to={`/board/${board.public_hash}`} key={board.id} className="block group">
                      <Card className="h-full hover:shadow-md transition-shadow border-t-4 border-t-transparent hover:border-t-primary cursor-pointer relative">
                         <div className="flex justify-between items-start mb-2">
                            <h3 className="font-bold text-lg text-gray-900 group-hover:text-primary truncate pr-2">{board.title}</h3>
                         </div>
                         <p className="text-gray-500 text-sm mb-4 line-clamp-2">{board.description || "Без описания"}</p>
                         <div className="flex justify-between items-center text-xs text-gray-400 mt-auto pt-4 border-t border-gray-100">
                             <span>Владелец: {board.owner_username || "Неизвестно"}</span>
                             <div className="flex items-center space-x-1" title="Лайки">
                                 <Heart className="h-3 w-3 fill-current text-red-500" />
                                 <span>{board.likes_count}</span>
                             </div>
                         </div>
                         {user && (
                             <button 
                                onClick={(e) => handleLike(e, board.id)}
                                className={`absolute top-4 right-4 p-2 rounded-full bg-white shadow-sm border transition-all opacity-0 group-hover:opacity-100 ${
                                  board.is_liked 
                                    ? 'text-red-500 border-red-200 hover:text-gray-400 hover:border-gray-200' 
                                    : 'text-gray-400 border-gray-200 hover:text-red-500 hover:border-red-200'
                                }`}
                                title={board.is_liked ? "Убрать лайк" : "Нравится"}
                             >
                                <Heart className={`h-4 w-4 ${board.is_liked ? 'fill-current' : ''}`} />
                             </button>
                         )}
                      </Card>
                   </Link>
                ))
             )
          ) : (
             myBoards.length === 0 ? (
                <div className="col-span-full text-center py-12 text-gray-500">Вы еще не создали и не присоединились ни к одной доске.</div>
             ) : (
                myBoards.map(board => (
                   // Всегда используем хеш
                   <Link to={`/board/${board.public_hash}`} key={board.id} className="block group">
                      <Card className="h-full hover:shadow-md transition-shadow border-t-4 border-t-transparent hover:border-t-primary cursor-pointer">
                         <div className="flex justify-between items-start mb-2">
                            <h3 className="font-bold text-lg text-gray-900 group-hover:text-primary truncate">{board.title}</h3>
                            {board.is_public && <div title="Публичная"><Globe className="h-4 w-4 text-gray-400" /></div>}
                         </div>
                         <p className="text-gray-500 text-sm mb-4 line-clamp-2">{board.description || "Без описания"}</p>
                         <div className="flex justify-between items-center text-xs text-gray-400 mt-auto pt-4 border-t border-gray-100">
                             <span>Создано: {new Date(board.created_at).toLocaleDateString()}</span>
                         </div>
                      </Card>
                   </Link>
                ))
             )
          )}
        </div>
      </main>

      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-bold mb-4">Создать новую доску</h2>
            <form onSubmit={handleCreateBoard} className="space-y-4">
               <Input 
                  label="Название" 
                  value={newBoardTitle} 
                  onChange={e => setNewBoardTitle(e.target.value)} 
                  required 
               />
               <Input 
                  label="Описание" 
                  value={newBoardDesc} 
                  onChange={e => setNewBoardDesc(e.target.value)} 
               />
               <label className="flex items-center space-x-2 text-sm text-gray-700">
                  <input 
                    type="checkbox" 
                    checked={newBoardPublic} 
                    onChange={e => setNewBoardPublic(e.target.checked)} 
                    className="rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <span>Сделать доску публичной</span>
               </label>
               
               <div className="flex justify-end space-x-2 mt-6">
                 <Button type="button" variant="ghost" onClick={() => setIsCreateModalOpen(false)}>Отмена</Button>
                 <Button type="submit">Создать</Button>
               </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};
