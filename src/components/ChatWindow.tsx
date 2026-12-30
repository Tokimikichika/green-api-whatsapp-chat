import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { Chat, Message } from '../types';
import { formatPhone, formatTime, initials } from '../utils/format';

interface Props {
  chat: Chat;
  messages: Message[];
  onSend: (chatId: string, text: string) => void;
}

function tickIcon(status: Message['status']): string {
  switch (status) {
    case 'sending':
      return '🕓';
    case 'sent':
      return '✓✓';
    case 'error':
      return '⚠';
    default:
      return '';
  }
}

export function ChatWindow({ chat, messages, onSend }: Props) {
  const [text, setText] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, chat.id]);

  function submit() {
    const value = text.trim();
    if (!value) return;
    onSend(chat.id, value);
    setText('');
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  }

  return (
    <div className="chat-window">
      <header className="chat-header">
        <div className="avatar">{initials(chat.name)}</div>
        <div className="chat-header-info">
          <div className="chat-name">{chat.name}</div>
          {chat.phone && (
            <div className="chat-subtitle">{formatPhone(chat.phone)}</div>
          )}
        </div>
      </header>

      <div className="messages">
        {messages.map((m) => (
          <div key={m.id} className={`msg ${m.fromMe ? 'out' : 'in'}`}>
            <div className="bubble">{m.text}</div>
            <div className="meta">
              {formatTime(m.timestamp)}
              {m.fromMe && (
                <span className={`tick tick-${m.status}`} title={m.status}>
                  {tickIcon(m.status)}
                </span>
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <footer className="composer">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Сообщение"
          aria-label="Текст сообщения"
        />
        <button
          type="button"
          className="send-btn"
          onClick={submit}
          disabled={!text.trim()}
          aria-label="Отправить"
        >
          ➤
        </button>
      </footer>
    </div>
  );
}
