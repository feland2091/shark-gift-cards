import { FormEvent, useEffect, useState } from 'react';
import { Activity, CreditCard, Eye, EyeOff, LogOut, QrCode, RefreshCw, Search, ShieldCheck, Store, UserPlus, Users } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';
type View = 'summary' | 'cards' | 'users';
type Role = 'admin' | 'manager' | 'seller';
type GiftCard = { id: string; public_token: string; initial_balance: string | number; balance: string | number; status: 'active' | 'blocked' | 'cancelled'; expires_at: string };
type User = { id: string; email: string; role: Role; password_hash: string; is_active: boolean; created_at: string };
const money = (value: string | number) => `$${Number(value).toLocaleString('es-CL')}`;
const roleLabel: Record<Role, string> = { admin: 'Administrador', manager: 'Encargado', seller: 'Vendedor' };
const statusLabel = { active: 'Activa', blocked: 'Bloqueada', cancelled: 'Cancelada' };

function tokenRole(value: string | null): Role | null {
  try { return value ? JSON.parse(atob(value.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'))).role : null; } catch { return null; }
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('shark_token'));
  const [role, setRole] = useState<Role | null>(() => tokenRole(localStorage.getItem('shark_token')));
  const [email, setEmail] = useState('chuetech');
  const [password, setPassword] = useState('');
  const [amount, setAmount] = useState('');
  const [card, setCard] = useState<GiftCard | null>(null);
  const [cards, setCards] = useState<GiftCard[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<Role>('seller');
  const [showPassword, setShowPassword] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [view, setView] = useState<View>('summary');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const authHeaders = () => ({ Authorization: `Bearer ${token}` });
  const loadCards = async () => {
    const query = new URLSearchParams({ ...(search ? { search } : {}), ...(status ? { status } : {}) });
    const response = await fetch(`${API_URL}/gift-cards?${query}`, { headers: authHeaders() });
    const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error ?? 'No fue posible cargar las Gift Cards');
    setCards(data.cards);
  };
  const loadUsers = async () => {
    const response = await fetch(`${API_URL}/users`, { headers: authHeaders() });
    const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error ?? 'No tienes permiso para ver usuarios');
    setUsers(data.users);
  };

  useEffect(() => { if (token) loadCards().catch(cause => setError(cause instanceof Error ? cause.message : 'Error de conexión')); }, [token, search, status]);
  useEffect(() => { if (token && view === 'users' && role === 'admin') loadUsers().catch(cause => setError(cause instanceof Error ? cause.message : 'Error de conexión')); }, [token, view, role]);

  const login = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const response = await fetch(`${API_URL}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim(), password }) });
      const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error ?? 'No fue posible validar el acceso');
      localStorage.setItem('shark_token', data.token); setToken(data.token); setRole(data.user.role);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Error de conexión'); } finally { setBusy(false); }
  };
  const createCard = async (event: FormEvent) => {
    event.preventDefault(); const value = Number(amount); setError('');
    if (!Number.isInteger(value) || value <= 5000) { setError('El valor debe ser entero y superior a $5.000'); return; }
    setBusy(true);
    try { const response = await fetch(`${API_URL}/gift-cards`, { method: 'POST', headers: { ...authHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: value }) }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error ?? 'No fue posible emitir la Gift Card'); setCard(data); setAmount(''); await loadCards(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Error de conexión'); } finally { setBusy(false); }
  };
  const createUser = async (event: FormEvent) => {
    event.preventDefault(); setError(''); if (role !== 'admin') { setError('Solo un administrador puede crear usuarios.'); return; }
    if (newPassword.length < 8) { setError('La contraseña debe tener al menos 8 caracteres.'); return; }
    setBusy(true);
    try { const response = await fetch(`${API_URL}/users`, { method: 'POST', headers: { ...authHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify({ email: newEmail.trim(), password: newPassword, role: newRole }) }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error ?? 'No fue posible crear el usuario'); setNewEmail(''); setNewPassword(''); setShowPassword(false); await loadUsers(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Error de conexión'); } finally { setBusy(false); }
  };
  const logout = () => { localStorage.removeItem('shark_token'); setToken(null); setRole(null); };
  if (!token) return <div className="grid min-h-screen place-items-center bg-slate-100 p-5"><form onSubmit={login} className="w-full max-w-md rounded-2xl bg-white p-8 shadow-soft"><div className="mb-8 flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-xl bg-aqua font-black text-navy">S</div><div><p className="font-bold text-navy">Shark Gift Cards</p><p className="text-sm text-slate-400">Acceso administrativo</p></div></div><label className="block text-sm font-medium text-slate-600">Usuario<input value={email} onChange={event => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-aqua" /></label><label className="mt-4 block text-sm font-medium text-slate-600">Contraseña<input type="password" value={password} onChange={event => setPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-aqua" /></label>{error && <p className="mt-4 text-sm text-red-500">{error}</p>}<button disabled={busy} className="mt-6 w-full rounded-xl bg-navy px-4 py-3 font-semibold text-white disabled:opacity-50">{busy ? 'Ingresando...' : 'Ingresar'}</button></form></div>;

  const activeCards = cards.filter(item => item.status === 'active');
  const circulation = activeCards.reduce((total, item) => total + Number(item.balance), 0);
  const refreshCards = () => loadCards().catch(cause => setError(cause instanceof Error ? cause.message : 'Error de conexión'));
  return <div className="min-h-screen bg-slate-100 lg:flex"><aside className="w-full bg-navy p-6 text-white lg:min-h-screen lg:w-72"><div className="mb-10 flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-aqua font-black text-navy">S</div><div><p className="font-bold">Shark</p><p className="text-xs text-slate-400">Gift Cards</p></div></div><p className="mb-4 text-xs uppercase tracking-widest text-slate-500">Workspace</p><nav className="space-y-2"><button onClick={() => setView('summary')} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left ${view === 'summary' ? 'bg-white/10' : 'text-slate-300'}`}><Activity size={18}/> Resumen</button><button onClick={() => setView('cards')} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left ${view === 'cards' ? 'bg-white/10' : 'text-slate-300'}`}><CreditCard size={18}/> Gift Cards</button>{role === 'admin' && <button onClick={() => setView('users')} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left ${view === 'users' ? 'bg-white/10' : 'text-slate-300'}`}><Users size={18}/> Usuarios</button>}<button className="flex w-full items-center gap-3 px-4 py-3 text-left text-slate-300"><Store size={18}/> Establecimiento</button></nav><button onClick={logout} className="mt-10 flex items-center gap-3 px-4 py-3 text-sm text-slate-400"><LogOut size={17}/> Cerrar sesión</button></aside><main className="min-w-0 flex-1 p-5 sm:p-10"><header className="mb-10 flex items-center justify-between"><div><p className="text-sm text-slate-400">chuetech - Agencia Informática</p><h1 className="text-3xl font-bold text-navy">{view === 'summary' ? 'Resumen del negocio' : view === 'cards' ? 'Gift Cards' : 'Usuarios'}</h1></div><ShieldCheck className="text-aqua"/></header>{error && <p className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>}{view === 'summary' && <><section className="grid gap-4 sm:grid-cols-3"><div className="card p-5"><p className="text-sm text-slate-500">Gift Cards activas</p><p className="mt-3 text-3xl font-bold text-navy">{activeCards.length}</p></div><div className="card p-5"><p className="text-sm text-slate-500">Saldo en circulación</p><p className="mt-3 text-3xl font-bold text-navy">{money(circulation)}</p></div><div className="card p-5"><p className="text-sm text-slate-500">Establecimientos</p><p className="mt-3 text-3xl font-bold text-navy">1</p></div></section><section className="card mt-6 max-w-xl p-6"><div className="mb-5 flex items-center gap-3"><QrCode className="text-aqua"/><div><h2 className="font-bold text-navy">Nueva Gift Card</h2><p className="text-sm text-slate-400">Emisión con QR y vigencia de 3 meses</p></div></div><form onSubmit={createCard} className="flex gap-3"><input value={amount} onChange={event => setAmount(event.target.value)} type="number" min="5001" step="1" placeholder="Valor entero, mínimo $5.001" className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-aqua"/><button disabled={busy} className="rounded-xl bg-navy px-5 py-3 font-semibold text-white disabled:opacity-50">{busy ? 'Emitiendo...' : 'Emitir'}</button></form>{card && <div className="mt-6 rounded-xl bg-slate-50 p-5"><p className="text-sm font-semibold text-navy">Gift Card emitida</p><p className="mt-2 break-all font-mono text-sm text-slate-600">{card.public_token}</p><p className="mt-2 text-sm text-slate-500">Saldo: {money(card.balance)} · Vence: {new Date(card.expires_at).toLocaleDateString('es-CL')}</p></div>}</section></>}{view === 'cards' && <section className="card p-6"><div className="mb-6 flex items-center justify-between"><div><h2 className="font-bold text-navy">Listado de tarjetas</h2><p className="text-sm text-slate-400">Consulta saldos, estados y vencimientos</p></div><button onClick={refreshCards} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-navy"><RefreshCw size={16}/> Actualizar</button></div><div className="mb-6 flex flex-col gap-3 sm:flex-row"><label className="relative flex-1"><Search className="absolute left-3 top-3 text-slate-400" size={17}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar por token público" className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 outline-none focus:border-aqua"/></label><select value={status} onChange={event => setStatus(event.target.value)} className="rounded-xl border border-slate-200 px-4 py-3"><option value="">Todos los estados</option><option value="active">Activas</option><option value="blocked">Bloqueadas</option><option value="cancelled">Canceladas</option></select></div><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-xs uppercase text-slate-400"><th className="px-3 py-3">Token</th><th className="px-3 py-3">Saldo inicial</th><th className="px-3 py-3">Saldo actual</th><th className="px-3 py-3">Estado</th><th className="px-3 py-3">Vencimiento</th></tr></thead><tbody>{cards.map(item => <tr key={item.id} className="border-b border-slate-50"><td className="px-3 py-4 font-mono text-xs">{item.public_token}</td><td className="px-3 py-4">{money(item.initial_balance)}</td><td className="px-3 py-4 font-semibold">{money(item.balance)}</td><td className="px-3 py-4">{statusLabel[item.status]}</td><td className="px-3 py-4">{new Date(item.expires_at).toLocaleDateString('es-CL')}</td></tr>)}</tbody></table>{cards.length === 0 && <p className="py-10 text-center text-sm text-slate-400">No hay Gift Cards que mostrar.</p>}</div></section>}{view === 'users' && <section className="grid gap-6 xl:grid-cols-[360px_1fr]"><form onSubmit={createUser} className="card h-fit p-6"><div className="mb-5 flex items-center gap-3"><UserPlus className="text-aqua"/><div><h2 className="font-bold text-navy">Nuevo usuario</h2><p className="text-sm text-slate-400">Solo administradores pueden crear accesos</p></div></div><label className="block text-sm font-medium text-slate-600">Correo o usuario<input required value={newEmail} onChange={event => setNewEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-aqua" /></label><label className="mt-4 block text-sm font-medium text-slate-600">Rol<select value={newRole} onChange={event => setNewRole(event.target.value as Role)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"><option value="manager">Encargado</option><option value="seller">Vendedor</option><option value="admin">Administrador</option></select></label><label className="mt-4 block text-sm font-medium text-slate-600">Contraseña<div className="relative mt-2"><input required minLength={8} type={showPassword ? 'text' : 'password'} value={newPassword} onChange={event => setNewPassword(event.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 pr-11 outline-none focus:border-aqua" placeholder="Mínimo 8 caracteres"/><button type="button" aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-3 text-slate-400">{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></label><button disabled={busy} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-4 py-3 font-semibold text-white disabled:opacity-50">{busy ? 'Guardando...' : 'Crear usuario'}</button></form><div className="card p-6"><div className="mb-5 flex items-center justify-between"><div><h2 className="font-bold text-navy">Usuarios actuales</h2><p className="text-sm text-slate-400">La contraseña nunca se muestra en texto plano</p></div><button onClick={() => loadUsers().catch(cause => setError(cause instanceof Error ? cause.message : 'Error de conexión'))} className="rounded-xl border border-slate-200 p-2 text-slate-500"><RefreshCw size={17}/></button></div><div className="space-y-4">{users.map(user => <div key={user.id} className="rounded-xl border border-slate-100 p-4"><div className="flex items-start justify-between gap-3"><div><p className="font-semibold text-navy">{user.email}</p><p className="mt-1 text-xs text-slate-500">{roleLabel[user.role]} · {user.is_active ? 'Activo' : 'Inactivo'}</p></div><span className="rounded-full bg-aqua/10 px-3 py-1 text-xs font-semibold text-cyan-700">{roleLabel[user.role]}</span></div><p className="mt-4 text-xs text-slate-500">Hash de contraseña (scrypt)</p><p className="mt-1 break-all rounded-lg bg-slate-50 p-3 font-mono text-[11px] text-slate-600">{user.password_hash}</p></div>)}</div></div></section>}</main></div>;
}

export default App;
