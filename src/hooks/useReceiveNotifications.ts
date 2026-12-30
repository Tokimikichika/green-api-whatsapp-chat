import { useEffect, useRef, useState } from 'react';
import { deleteNotification, receiveNotification } from '../api/greenApi';
import type { Credentials, IncomingNotificationBody } from '../types';

export type PollStatus = 'idle' | 'polling' | 'error';

/**
 * Долгий опрос очереди уведомлений GREEN-API (технология HTTP API):
 * ReceiveNotification → обработка → DeleteNotification.
 */
export function useReceiveNotifications(
  credentials: Credentials | null,
  onIncoming: (body: IncomingNotificationBody) => void,
) {
  const [status, setStatus] = useState<PollStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const onIncomingRef = useRef(onIncoming);
  onIncomingRef.current = onIncoming;

  useEffect(() => {
    if (!credentials) {
      setStatus('idle');
      setError(null);
      return;
    }

    const cfg: Credentials = credentials;
    let cancelled = false;

    async function poll() {
      while (!cancelled) {
        try {
          setStatus('polling');
          setError(null);

          const notification = await receiveNotification(cfg);
          if (cancelled) return;

          if (notification) {
            // Сначала обрабатываем, затем удаляем из очереди.
            onIncomingRef.current(notification.body);
            try {
              await deleteNotification(cfg, notification.receiptId);
            } catch {
              // Уведомление будет выдано повторно; дедупликация выполняется по idMessage.
            }
          }
        } catch (e) {
          if (cancelled) return;
          setStatus('error');
          setError(e instanceof Error ? e.message : 'Ошибка получения уведомлений');
          await new Promise<void>((resolve) => {
            setTimeout(resolve, 5000);
          });
        }
      }
    }

    poll();

    return () => {
      cancelled = true;
    };
  }, [credentials]);

  return { status, error };
}
