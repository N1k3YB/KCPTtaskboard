import { useEffect, useRef, useState, useCallback } from 'react';
import type { WSMessage, WSMessageType } from '../types';

const WS_URL = 'ws://localhost:8000/ws';

export const useBoardSocket = (boardId: number | null) => {
  const socketRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<WSMessage | null>(null);

  useEffect(() => {
    if (!boardId) return;

    const token = localStorage.getItem('token');
    const url = `${WS_URL}/${boardId}${token ? `?token=${token}` : ''}`;
    
    const ws = new WebSocket(url);

    ws.onopen = () => {
      setIsConnected(true);
    };

    ws.onmessage = (event) => {
      try {
        const message: WSMessage = JSON.parse(event.data);
        setLastMessage(message);
      } catch (e) {
        console.error('Failed to parse WS message', e);
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
    };

    ws.onerror = (error) => {
      console.error('WebSocket Error:', error);
    };

    socketRef.current = ws;

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, [boardId]);

  const send = useCallback((type: WSMessageType, data: any) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      const message = JSON.stringify({ type, data });
      socketRef.current.send(message);
    } else {
      console.warn('WebSocket not connected, cannot send:', type);
    }
  }, []);

  return { isConnected, lastMessage, send };
};
