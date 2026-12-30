export interface Credentials {
  idInstance: string;
  apiTokenInstance: string;
  apiUrl: string;
}

export interface Chat {
  /** chatId WhatsApp (например, 79991234567@c.us). */
  id: string;
  /** Отображаемое имя собеседника. */
  name: string;
  /** Номер телефона получателя (цифры), если чат создан по номеру. */
  phone?: string;
  createdAt: number;
}

export type MessageStatus = 'sending' | 'sent' | 'error';

export interface Message {
  id: string;
  chatId: string;
  text: string;
  fromMe: boolean;
  timestamp: number;
  status: MessageStatus;
}

/**
 * Входящее уведомление (тело метода ReceiveNotification).
 * Описан минимальный набор полей, необходимый для текстовых сообщений.
 */
export interface IncomingNotificationBody {
  typeWebhook: string;
  idMessage?: string;
  timestamp?: number;
  senderData: {
    chatId: string;
    chatName?: string;
    chatType?: string;
    sender?: string;
    senderName?: string;
    senderContactName?: string;
    senderPhoneNumber?: number;
  };
  messageData: {
    typeMessage: string;
    textMessageData?: {
      textMessage: string;
    };
    extendedTextMessageData?: {
      text: string;
    };
  };
}
