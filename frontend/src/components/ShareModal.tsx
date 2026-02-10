import React, { useEffect } from 'react';
import { Card, Input, Button } from './UI';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShare: (email: string, canEdit: boolean) => Promise<void>;
  onTogglePublic: (isPublic: boolean) => Promise<void>;
  publicLink: string;
  isPublic: boolean;
}

export const ShareModal: React.FC<ShareModalProps> = ({ 
  isOpen, 
  onClose, 
  onShare, 
  onTogglePublic,
  publicLink,
  isPublic 
}) => {
  const [email, setEmail] = React.useState('');
  const [canEdit, setCanEdit] = React.useState(true);
  const [loading, setLoading] = React.useState(false);
  const [msg, setMsg] = React.useState('');
  const [isPublicState, setIsPublicState] = React.useState(isPublic);

  useEffect(() => {
    setIsPublicState(isPublic);
  }, [isPublic]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onShare(email, canEdit);
      setMsg('Приглашение отправлено!');
      setEmail('');
    } catch (error) {
        setMsg('Не удалось поделиться.');
    } finally {
      setLoading(false);
    }
  };

  const handlePublicToggle = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = e.target.checked;
      setIsPublicState(newValue);
      try {
          await onTogglePublic(newValue);
          if (newValue) {
            setMsg('Доска теперь публичная!');
          } else {
            setMsg('Доска теперь приватная');
          }
      } catch (error) {
          setIsPublicState(!newValue); // Revert on error
          console.error(error);
      }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(publicLink);
    setMsg('Ссылка скопирована!');
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
      <Card className="w-full max-w-md relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-gray-700">✕</button>
        <h2 className="text-xl font-bold mb-4">Поделиться доской</h2>

        {/* Переключатель: сделать доску видимой для всех */}
        <div className="mb-6">
            <label className="flex items-center space-x-2 mb-4 p-3 bg-gray-50 rounded border border-gray-200 cursor-pointer">
                <input 
                    type="checkbox" 
                    checked={isPublicState}
                    onChange={handlePublicToggle}
                    className="rounded text-primary h-5 w-5"
                />
                <div className="flex flex-col">
                    <span className="font-medium text-gray-900">Сделать публичной</span>
                    <span className="text-xs text-gray-500">Доска будет видна в списке публичных досок и доступна по ссылке всем (только просмотр)</span>
                </div>
            </label>

            {/* Ссылка для просмотра — показываем только если доска публичная */}
            {isPublicState && (
              <>
                <label className="block text-sm font-medium text-gray-700 mb-2">Публичная ссылка (только просмотр)</label>
                <div className="flex space-x-2">
                  <Input readOnly value={publicLink} className="bg-gray-50" />
                  <Button onClick={copyLink} variant="secondary">Копировать</Button>
                </div>
                <p className="text-xs text-gray-500 mt-1">Любой пользователь (включая гостей) может просматривать доску по этой ссылке</p>
              </>
            )}
        </div>

        <hr className="my-6 border-gray-200" />

        {/* Приглашение конкретного человека по email */}
        <form onSubmit={handleSubmit} className="space-y-4">
           <h3 className="text-md font-semibold">Пригласить для редактирования</h3>
           <p className="text-xs text-gray-500">Приглашённый пользователь сможет редактировать доску</p>
           <Input 
              placeholder="user@example.com" 
              type="email" 
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
           />
           <label className="flex items-center space-x-2 text-sm">
             <input 
                type="checkbox" 
                checked={canEdit}
                onChange={e => setCanEdit(e.target.checked)}
                className="rounded text-primary"
             />
             <span>Может редактировать</span>
           </label>
           
           <div className="flex justify-between items-center">
             <span className="text-sm text-green-600">{msg}</span>
             <Button type="submit" isLoading={loading}>Отправить приглашение</Button>
           </div>
        </form>
      </Card>
    </div>
  );
};
