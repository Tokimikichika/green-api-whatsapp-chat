export function normalizePhone(input: string): string {
  return input.replace(/\D/g, '');
}

/** Номер телефона с кодом страны (10–15 цифр). */
export function isValidWhatsAppPhone(phone: string): boolean {
  return phone.length >= 10 && phone.length <= 15;
}

/** Формирует chatId WhatsApp из номера телефона. */
export function toChatId(phone: string): string {
  return `${phone}@c.us`;
}

/** Извлекает номер телефона из chatId вида 79991234567@c.us (иначе null). */
export function chatIdToPhone(chatId: string): string | null {
  const match = /^(\d+)@c\.us$/.exec(chatId);
  return match ? match[1] : null;
}

export function formatPhone(phone: string): string {
  const p = normalizePhone(phone);
  if (p.length === 11 && p.startsWith('7')) {
    return `+7 ${p.slice(1, 4)} ${p.slice(4, 7)}-${p.slice(7, 9)}-${p.slice(9)}`;
  }
  if (p.length === 12 && p.startsWith('375')) {
    return `+375 ${p.slice(3, 5)} ${p.slice(5, 8)}-${p.slice(8, 10)}-${p.slice(10)}`;
  }
  return `+${p}`;
}

export function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'сейчас';
  if (minutes < 60) return `${minutes} мин`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ч`;
  const days = Math.floor(hours / 24);
  return `${days} д`;
}

export function initials(name: string): string {
  const clean = name.trim();
  if (!clean) return '?';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean[0].toUpperCase();
}
