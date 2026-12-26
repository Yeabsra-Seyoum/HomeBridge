'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { CHAT_SOCKET_URL } from '@/lib/public-api';
import { useAuthContext } from '@/providers/AuthProvider';
import type { StoredMessage } from '../lib/thread';

const ACK_TIMEOUT_MS = 8000;

export type SocketStatus = 'connecting' | 'online' | 'offline';
export type ReadReceipt = { conversationId: string; readerId: string };
type ServerError = { statusCode: number; message: string | string[] };

type Handlers = {
  onMessage: (message: StoredMessage) => void;
  onRead: (receipt: ReadReceipt) => void;
  // The connection came back, so messages may have been missed meanwhile.
  onReconnect: () => void;
};

const textOf = ({ message }: ServerError) =>
  Array.isArray(message) ? message[0] : message;

/** Keeps one authenticated connection to the backend's /chat namespace. */
export function useChatSocket(handlers: Handlers) {
  const { getAccessToken } = useAuthContext();
  const [status, setStatus] = useState<SocketStatus>('connecting');
  const socketRef = useRef<Socket | null>(null);
  // True only between the server's "ready" and the next disconnect.
  const readyRef = useRef(false);
  const latest = useRef(handlers);

  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => {
    let refreshToken = false;
    let triedFreshToken = false;
    let wasOnline = false;
    let closed = false;

    const socket = io(CHAT_SOCKET_URL, {
      // Called on every (re)connection, so an expired token is replaced.
      auth: (send) => {
        void getAccessToken({ refresh: refreshToken }).then((token) => {
          refreshToken = false;
          send({ token });
        });
      },
    });
    socketRef.current = socket;

    socket.on('ready', () => {
      readyRef.current = true;
      triedFreshToken = false;
      setStatus('online');
      if (wasOnline) latest.current.onReconnect();
      wasOnline = true;
    });
    socket.on('connect_error', () => setStatus('offline'));
    socket.on('disconnect', (reason) => {
      readyRef.current = false;
      if (closed) return;
      setStatus('offline');
      // The server closed it, which means the token was refused. Socket.IO
      // does not reconnect by itself then; try once with a new token.
      if (reason === 'io server disconnect' && !triedFreshToken) {
        triedFreshToken = true;
        refreshToken = true;
        socket.connect();
      }
    });
    socket.on('newMessage', (message: StoredMessage) =>
      latest.current.onMessage(message),
    );
    socket.on('messageRead', (receipt: ReadReceipt) =>
      latest.current.onRead(receipt),
    );

    return () => {
      closed = true;
      readyRef.current = false;
      socketRef.current = null;
      socket.disconnect();
    };
  }, [getAccessToken]);

  const isReady = useCallback(() => readyRef.current, []);

  /** Resolves with the stored message; rejects when delivery failed. */
  const send = useCallback(
    async (conversationId: string, body: string): Promise<StoredMessage> => {
      const socket = socketRef.current;
      if (!socket || !readyRef.current) throw new Error('Not connected.');

      // A refused message is answered with an "exception" event instead of an
      // acknowledgement.
      let onRefused: (error: ServerError) => void = () => {};
      const refused = new Promise<never>((_, reject) => {
        onRefused = (error) => reject(new Error(textOf(error)));
        socket.once('exception', onRefused);
      });
      const acknowledged = socket
        .timeout(ACK_TIMEOUT_MS)
        .emitWithAck('sendMessage', { conversationId, body })
        .catch(() => {
          throw new Error('The connection dropped before it was delivered.');
        }) as Promise<StoredMessage>;
      try {
        return await Promise.race([acknowledged, refused]);
      } finally {
        socket.off('exception', onRefused);
        // The losing promise may still reject; that is already handled.
        acknowledged.catch(() => {});
      }
    },
    [],
  );

  return { status, isReady, send };
}
