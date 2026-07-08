import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, auth } from '../api/client';
import { Logo } from '../components/Logo';

export function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('demo@modo.ai');
  const [password, setPassword] = useState('modo123');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      auth.save(await api.login(email, password));
      navigate('/');
    } catch {
      setError('Credenciais inválidas ou backend fora do ar (npm run dev em /backend).');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-glow" />
      <div className="card login-card">
        <div className="logo"><Logo height={30} /></div>
        <h2>Attention Intelligence</h2>
        <p style={{ fontSize: 12.5, color: 'var(--ink-faint)' }}>Sua empresa tem um modo. A MODO revela.</p>
        <form onSubmit={handleSubmit}>
          <label className="field">E-mail
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label className="field">Senha
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
        </form>
        {error && <div className="login-error">{error}</div>}
        <p className="hint mono">DEMO: demo@modo.ai / modo123</p>
      </div>
    </div>
  );
}
