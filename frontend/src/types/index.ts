export interface User {
  id: number;
  email: string;
  username: string;
  is_active: boolean;
}

export interface Token {
  access_token: string;
  token_type: string;
}

export interface CanvasObject {
  id: string;
  board_id: number;
  type: 'text' | 'image' | 'rect' | 'circle' | 'line';
  x: number;
  y: number;
  width?: number;
  height?: number;
  rotation: number;
  content?: string;
  properties: Record<string, any>;
  z_index: number;
}

export interface BoardAccess {
  id: number;
  board_id: number;
  user_id: number;
  can_edit: boolean;
  user?: User;
}

export interface Board {
  id: number;
  title: string;
  description?: string;
  owner_id: number;
  owner_username?: string;
  is_public: boolean;
  public_hash?: string;
  created_at: string;
  updated_at: string;
  objects: CanvasObject[];
  likes_count: number;
  is_liked?: boolean;
  shared_with?: BoardAccess[];
  owner?: User;
}

export interface BoardCreate {
  title: string;
  description?: string;
  is_public?: boolean;
}

export interface BoardUpdate {
  title?: string;
  description?: string;
  is_public?: boolean;
}

// Типы сообщений для общения между браузером и сервером в реальном времени
export type WSMessageType = 
  | 'CREATE_OBJECT' 
  | 'UPDATE_OBJECT' 
  | 'DELETE_OBJECT' 
  | 'OBJECT_CREATED' 
  | 'OBJECT_UPDATED' 
  | 'OBJECT_DELETED'
  | 'FOCUS'
  | 'UNFOCUS'
  | 'OBJECT_FOCUSED'
  | 'OBJECT_UNFOCUSED'
  | 'INITIAL_STATE'
  | 'DRAG_PREVIEW'
  | 'OBJECT_DRAG_PREVIEW'
  | 'ERROR';

export interface WSMessage {
  type: WSMessageType;
  data: any;
  user?: string;
}
