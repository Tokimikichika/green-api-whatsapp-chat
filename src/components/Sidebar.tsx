import { useState, type FormEvent } from 'react';
import type { Chat, Message } from '../types';
import { formatRelativeTime, initials } from '../utils/format';
import type { PollStatus } from '../hooks/useReceiveNotifications';

interface Props {
  chats: Chat[];
  messages: Record<string, Message[]>;
  activeChatId: string | null;
  onSelect: (id: string) => void;
  onCreateChat: (phone: string) => void;
  onLogout: () => void;
  pollStatus: PollStatus;
  pollError: string | null;
  error: string | null;
  onClearError: () => void;
}

export function Sidebar({
  chats,
  messages,
  activeChatId,
  onSelect,
  onCreateChat,
  onLogout,
  pollStatus,
  pollError,
  error,
  onClearError,
}: Props) {
  const [phone, setPhone] = useState('');

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    const value = phone.trim();
    if (!value) return;
    onCreateChat(value);
    setPhone('');
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="brand">
          <span className="brand-mark">W</span>
          WhatsApp
        </div>
        <button type="button" className="logout-btn" onClick={onLogout}>
          Выйти
        </button>
      </div>

      <form className="new-chat" onSubmit={handleCreate}>
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Номер получателя, напр. 79991234567"
          inputMode="tel"
          aria-label="Номер телефона получателя"
        />
        <button type="submit" disabled={!phone.trim()}>
          Создать
        </button>
      </form>

      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button type="button" onClick={onClearError} aria-label="Закрыть">
            ×
          </button>
        </div>
      )}

      <div className="chat-list">
        {chats.length === 0 ? (
          <p className="chat-empty">
            Чатов пока нет.
            <br />
            Введите номер телефона получателя выше, чтобы создать новый чат.
          </p>
        ) : (
          chats.map((chat) => {
            const list = messages[chat.id] ?? [];
            const last = list[list.length - 1];
            return (
              <button
                key={chat.id}
                type="button"
                className={`chat-item ${chat.id === activeChatId ? 'active' : ''}`}
                onClick={() => onSelect(chat.id)}
              >
                <div className="avatar">{initials(chat.name)}</div>
                <div className="chat-item-body">
                  <div className="chat-item-top">
                    <span className="chat-item-name">{chat.name}</span>
                    {last && (
                      <span className="chat-item-time">
                        {formatRelativeTime(last.timestamp)}
                      </span>
                    )}
                  </div>
                  <div className="chat-item-preview">
                    {last ? last.text : 'Новый чат'}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      <div className="sidebar-footer">
        <div className="status-line">
          <span className={`status-dot ${pollStatus}`} />
          {pollStatus === 'polling' && 'Получение сообщений активно'}
          {pollStatus === 'error' && 'Ошибка получения сообщений'}
          {pollStatus === 'idle' && 'Ожидание…'}
        </div>
        {pollError && <div className="status-line">{pollError}</div>}
      </div>
    </aside>
  );
}
