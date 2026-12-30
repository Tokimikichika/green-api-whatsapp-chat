import type { Credentials, IncomingNotificationBody } from '../types';

const DEFAULT_API_URL = 'https://api.green-api.com';

export class ApiError extends Error {
  status: number;
  payload: unknown;

  constructor(status: number, payload: unknown) {
    super(extractErrorMessage(payload, status));
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

function extractErrorMessage(payload: unknown, status: number): string {
  if (typeof payload === 'string' && payload.length > 0) return payload;
  if (payload && typeof payload === 'object') {
    const p = payload as Record<string, unknown>;
    if (typeof p.message === 'string' && p.message) return p.message;
    if (typeof p.error === 'string' && p.error) return p.error;
    if (typeof p.reason === 'string' && p.reason) return p.reason;
  }
  return `Ошибка запроса (HTTP ${status})`;
}

function baseUrl(cfg: Credentials): string {
  const host = (cfg.apiUrl || DEFAULT_API_URL).replace(/\/+$/, '');
  return `${host}/waInstance${cfg.idInstance}`;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const text = await res.text();

  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    throw new ApiError(res.status, data);
  }

  return data as T;
}

/* ------------------------------------------------------------------ */
/* SendMessage — отправка текстового сообщения                         */
/* ------------------------------------------------------------------ */

export interface SendMessageResponse {
  idMessage?: string;
}

export function sendMessage(
  cfg: Credentials,
  chatId: string,
  message: string,
): Promise<SendMessageResponse> {
  return request<SendMessageResponse>(`${baseUrl(cfg)}/sendMessage/${cfg.apiTokenInstance}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chatId, message }),
  });
}

/* ------------------------------------------------------------------ */
/* ReceiveNotification / DeleteNotification — получение сообщений      */
/* ------------------------------------------------------------------ */

export interface ReceiveNotificationResponse {
  receiptId: number;
  body: IncomingNotificationBody;
}

export function receiveNotification(
  cfg: Credentials,
  receiveTimeout = 5,
): Promise<ReceiveNotificationResponse | null> {
  return request<ReceiveNotificationResponse | null>(
    `${baseUrl(cfg)}/receiveNotification/${cfg.apiTokenInstance}?receiveTimeout=${receiveTimeout}`,
  );
}

export interface DeleteNotificationResponse {
  result: boolean;
}

export function deleteNotification(
  cfg: Credentials,
  receiptId: number,
): Promise<DeleteNotificationResponse> {
  return request<DeleteNotificationResponse>(
    `${baseUrl(cfg)}/deleteNotification/${cfg.apiTokenInstance}/${receiptId}`,
    { method: 'DELETE' },
  );
}

/* ------------------------------------------------------------------ */
/* Утилиты обработки входящего уведомления                             */
/* ------------------------------------------------------------------ */

/** Возвращает текст входящего сообщения либо null, если это не текст. */
export function extractIncomingText(body: IncomingNotificationBody): string | null {
  const md = body.messageData;
  if (!md) return null;

  if (md.typeMessage === 'textMessage' && md.textMessageData?.textMessage != null) {
    return md.textMessageData.textMessage;
  }

  if (
    md.typeMessage === 'extendedTextMessage' &&
    md.extendedTextMessageData?.text != null
  ) {
    return md.extendedTextMessageData.text;
  }

  return null;
}
