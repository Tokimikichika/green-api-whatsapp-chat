import { useCallback, useMemo, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { Sidebar } from './components/Sidebar';
import { ChatWindow } from './components/ChatWindow';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useReceiveNotifications } from './hooks/useReceiveNotifications';
import { extractIncomingText, sendMessage } from './api/greenApi';
import type { Chat, Credentials, IncomingNotificationBody, Message } from './types';
import {
  chatIdToPhone,
  formatPhone,
  isValidWhatsAppPhone,
  normalizePhone,
  toChatId,
} from './utils/format';

export default function App() {
  const [credentials, setCredentials] = useLocalStorage<Credentials | null>(
    'wa-chat:credentials',
    null,
  );
  const [chats, setChats] = useLocalStorage<Chat[]>('wa-chat:chats', []);
  const [messages, setMessages] = useLocalStorage<Record<string, Message[]>>(
    'wa-chat:messages',
    {},
  );
  const [activeChatId, setActiveChatId] = useLocalStorage<string | null>(
    'wa-chat:active',
    null,
  );

  const [error, setError] = useState<string | null>(null);

  /* ------------------------------ auth ------------------------------ */

  const handleLogin = useCallback(
    (creds: Credentials) => {
      setCredentials(creds);
      setError(null);
    },
    [setCredentials],
  );

  const handleLogout = useCallback(() => {
    setCredentials(null);
    setChats([]);
    setMessages({});
    setActiveChatId(null);
    setError(null);
  }, [setCredentials, setChats, setMessages, setActiveChatId]);

  /* --------------------------- create chat --------------------------- */

  const handleCreateChat = useCallback(
    (phoneRaw: string) => {
      const phone = normalizePhone(phoneRaw);
      if (!isValidWhatsAppPhone(phone)) {
        setError('Введите номер телефона с кодом страны (например, 79991234567).');
        return;
      }

      const chatId = toChatId(phone);
      const existing = chats.find((c) => c.id === chatId || c.phone === phone);
      if (existing) {
        setActiveChatId(existing.id);
        setError(null);
        return;
      }

      const chat: Chat = {
        id: chatId,
        name: formatPhone(phone),
        phone,
        createdAt: Date.now(),
      };
      setChats((prev) =>
        prev.some((c) => c.id === chatId) ? prev : [chat, ...prev],
      );
      setActiveChatId(chatId);
      setError(null);
    },
    [chats, setChats, setActiveChatId],
  );

  /* ----------------------------- send msg ---------------------------- */

  const handleSend = useCallback(
    async (chatId: string, text: string) => {
      if (!credentials) return;
      const msg: Message = {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        chatId,
        text,
        fromMe: true,
        timestamp: Date.now(),
        status: 'sending',
      };

      setMessages((prev) => ({
        ...prev,
        [chatId]: [...(prev[chatId] ?? []), msg],
      }));

      try {
        await sendMessage(credentials, chatId, text);
        setMessages((prev) => ({
          ...prev,
          [chatId]: (prev[chatId] ?? []).map((m) =>
            m.id === msg.id ? { ...m, status: 'sent' } : m,
          ),
        }));
      } catch (e) {
        setMessages((prev) => ({
          ...prev,
          [chatId]: (prev[chatId] ?? []).map((m) =>
            m.id === msg.id ? { ...m, status: 'error' } : m,
          ),
        }));
        setError(e instanceof Error ? e.message : 'Не удалось отправить сообщение.');
      }
    },
    [credentials, setMessages],
  );

  /* --------------------------- incoming msg --------------------------- */

  const handleIncoming = useCallback(
    (body: IncomingNotificationBody) => {
      if (body.typeWebhook !== 'incomingMessageReceived') return;
      const text = extractIncomingText(body);
      if (text == null) return;

      const sd = body.senderData;
      const incomingChatId = sd.chatId;
      const phone = chatIdToPhone(incomingChatId) ?? undefined;
      const name =
        sd.senderName ||
        sd.chatName ||
        sd.senderContactName ||
        (phone ? formatPhone(phone) : incomingChatId);

      const existingById = chats.find((c) => c.id === incomingChatId);
      const existingByPhone = phone ? chats.find((c) => c.phone === phone) : undefined;

      let canonicalId = incomingChatId;

      if (existingById) {
        canonicalId = existingById.id;
        // Уточняем имя, если ранее был только номер телефона.
        if (
          existingById.name.startsWith('+') &&
          name &&
          !name.startsWith('+') &&
          existingById.name !== name
        ) {
          setChats((prev) =>
            prev.map((c) => (c.id === existingById.id ? { ...c, name } : c)),
          );
        }
      } else if (existingByPhone) {
        canonicalId = existingByPhone.id;
      } else {
        const newChat: Chat = {
          id: incomingChatId,
          name,
          phone,
          createdAt: Date.now(),
        };
        setChats((prev) =>
          prev.some((c) => c.id === incomingChatId) ? prev : [newChat, ...prev],
        );
      }

      const msg: Message = {
        id:
          body.idMessage ??
          `in-${body.timestamp ?? Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        chatId: canonicalId,
        text,
        fromMe: false,
        timestamp: (body.timestamp ?? Math.floor(Date.now() / 1000)) * 1000,
        status: 'sent',
      };

      setMessages((prev) => {
        const list = prev[canonicalId] ?? [];
        if (list.some((m) => m.id === msg.id)) return prev;
        return { ...prev, [canonicalId]: [...list, msg] };
      });
    },
    [chats, setChats, setMessages],
  );

  /* --------------------------- polling --------------------------- */

  const { status: pollStatus, error: pollError } = useReceiveNotifications(
    credentials,
    handleIncoming,
  );

  /* --------------------------- derived --------------------------- */

  const sortedChats = useMemo(() => {
    const timeOf = (chat: Chat) => {
      const list = messages[chat.id] ?? [];
      return list.length ? list[list.length - 1].timestamp : chat.createdAt;
    };
    return [...chats].sort((a, b) => timeOf(b) - timeOf(a));
  }, [chats, messages]);

  const activeChat = chats.find((c) => c.id === activeChatId) ?? null;

  /* --------------------------- render --------------------------- */

  if (!credentials) {
    return <AuthScreen onLogin={handleLogin} error={error} />;
  }

  return (
    <div className="app">
      <Sidebar
        chats={sortedChats}
        messages={messages}
        activeChatId={activeChatId}
        onSelect={setActiveChatId}
        onCreateChat={handleCreateChat}
        onLogout={handleLogout}
        pollStatus={pollStatus}
        pollError={pollError}
        error={error}
        onClearError={() => setError(null)}
      />

      <main className="main">
        {activeChat ? (
          <ChatWindow
            chat={activeChat}
            messages={messages[activeChat.id] ?? []}
            onSend={handleSend}
          />
        ) : (
          <div className="empty-state">
            <div className="big">💬</div>
            <h2>Выберите или создайте чат</h2>
            <p>
              Введите номер телефона получателя в поле слева и нажмите
              «Создать». После этого вы сможете отправлять и получать
              текстовые сообщения в WhatsApp.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
