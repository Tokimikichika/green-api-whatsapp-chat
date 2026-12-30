import { useState, type FormEvent } from 'react';
import type { Credentials } from '../types';

const DEFAULT_API_URL = 'https://api.green-api.com';

interface Props {
  onLogin: (creds: Credentials) => void;
  error: string | null;
}

export function AuthScreen({ onLogin, error }: Props) {
  const [idInstance, setIdInstance] = useState('');
  const [apiTokenInstance, setApiTokenInstance] = useState('');
  const [apiUrl, setApiUrl] = useState(DEFAULT_API_URL);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!idInstance.trim() || !apiTokenInstance.trim()) return;
    onLogin({
      idInstance: idInstance.trim(),
      apiTokenInstance: apiTokenInstance.trim(),
      apiUrl: apiUrl.trim() || DEFAULT_API_URL,
    });
  }

  return (
    <div className="auth">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="auth-logo">W</div>
        <h1>Вход в чат WhatsApp</h1>
        <p className="auth-subtitle">
          Введите учётные данные инстанса GREEN-API
        </p>

        <label>
          <span>idInstance</span>
          <input
            value={idInstance}
            onChange={(e) => setIdInstance(e.target.value)}
            placeholder="1101000000"
            autoFocus
            required
          />
        </label>

        <label>
          <span>apiTokenInstance</span>
          <input
            value={apiTokenInstance}
            onChange={(e) => setApiTokenInstance(e.target.value)}
            placeholder="токен из личного кабинета"
            required
          />
        </label>

        <label>
          <span>
            apiUrl <em>(необязательно)</em>
          </span>
          <input
            value={apiUrl}
            onChange={(e) => setApiUrl(e.target.value)}
            placeholder={DEFAULT_API_URL}
          />
        </label>

        {error && <div className="auth-error">{error}</div>}

        <button type="submit" className="btn-primary">
          Войти
        </button>

        <p className="auth-hint">
          Данные доступа можно получить в{' '}
          <a
            href="https://console.green-api.com/instanceList"
            target="_blank"
            rel="noreferrer"
          >
            личном кабинете GREEN-API
          </a>
        </p>
      </form>
    </div>
  );
}
