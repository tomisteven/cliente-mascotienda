import React, { useContext, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import {
  ArrowRight, Eye, EyeOff, Lock, Mail, Package, ShieldCheck,
  ShoppingBag, Sparkles, Store, TrendingUp
} from 'lucide-react';

const FEATURES = [
  {
    icon: ShoppingBag,
    title: 'Punto de venta ágil',
    description: 'Cobrá en segundos y actualizá el stock automáticamente.'
  },
  {
    icon: Package,
    title: 'Inventario inteligente',
    description: 'Alertas de reposición y control de cada producto.'
  },
  {
    icon: TrendingUp,
    title: 'Decisiones con datos',
    description: 'Ventas, ganancias y productos más vendidos en tiempo real.'
  }
];

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, user } = useContext(AuthContext);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const success = await login(email.trim(), password);

    if (!success) {
      setError('No pudimos iniciar sesión. Verificá tu email y contraseña.');
    }
    setLoading(false);
  };

  const year = new Date().getFullYear();

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950 text-textLight lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Panel de marca */}
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-950 via-slate-950 to-slate-950 p-12 lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -right-24 h-[28rem] w-[28rem] rounded-full bg-violet-600/15 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)',
            backgroundSize: '52px 52px'
          }}
        />

        <div className="relative">
          <div className="inline-flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-lg shadow-indigo-950/40 backdrop-blur">
              <Store size={23} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-extrabold uppercase tracking-[0.22em] text-white">Mascotienda</p>
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-indigo-300/80">
                Gestión integral
              </p>
            </div>
          </div>

          <div className="mt-16 max-w-xl xl:mt-20">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-300">
              <Sparkles size={12} />
              Todo tu negocio en un solo lugar
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-white xl:text-5xl">
              Tu pet shop,{' '}
              <span className="bg-gradient-to-r from-indigo-300 via-violet-300 to-sky-300 bg-clip-text text-transparent">
                bajo control.
              </span>
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400 xl:text-base">
              Vendé, controlá tu stock y tomá mejores decisiones desde un panel simple, rápido y pensado para tu día a día.
            </p>
          </div>

          <div className="mt-12 space-y-4 xl:mt-14">
            {FEATURES.map(({ icon, title, description }) => (
              <div key={title} className="flex items-start gap-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-indigo-300">
                  {React.createElement(icon, { size: 16 })}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="mt-0.5 max-w-sm text-xs leading-relaxed text-slate-400">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center justify-between border-t border-white/10 pt-6">
          <p className="text-[11px] text-slate-500">© {year} Mascotienda</p>
          <div className="flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
            <ShieldCheck size={13} className="text-emerald-400/80" />
            Sistema seguro
          </div>
        </div>
      </section>

      {/* Panel del formulario */}
      <section className="relative flex min-h-screen items-center justify-center p-5 sm:p-8">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-full bg-indigo-600/10 blur-3xl" />
          <div className="absolute bottom-0 right-0 h-72 w-72 rounded-full bg-violet-600/5 blur-3xl" />
        </div>

        <div className="relative w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/20">
              <Store size={21} />
            </div>
            <div>
              <p className="text-sm font-extrabold uppercase tracking-[0.2em] text-textLight">Mascotienda</p>
              <p className="text-[10px] uppercase tracking-[0.16em] text-textMuted">Gestión integral</p>
            </div>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-400">Acceso al sistema</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-textLight">Bienvenido de nuevo</h2>
            <p className="mt-2 text-sm text-textMuted">Ingresá tus credenciales para continuar.</p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="email" className="mb-2 block text-xs font-semibold text-textMuted">
                Correo electrónico
              </label>
              <div className="group relative">
                <Mail
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-indigo-400"
                />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/70 py-3.5 pl-11 pr-4 text-sm text-textLight placeholder:text-slate-600 transition-all focus:border-indigo-500/60 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                  placeholder="tu@mascotienda.com"
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="password" className="block text-xs font-semibold text-textMuted">
                  Contraseña
                </label>
                <span className="text-[10px] text-slate-600">Solo personal autorizado</span>
              </div>
              <div className="group relative">
                <Lock
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-indigo-400"
                />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/70 py-3.5 pl-11 pr-12 text-sm text-textLight placeholder:text-slate-600 transition-all focus:border-indigo-500/60 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-white/5 hover:text-textLight"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-3.5 py-3 text-xs leading-relaxed text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition-all hover:from-indigo-600 hover:to-violet-700 hover:shadow-indigo-500/30 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Ingresando...
                </>
              ) : (
                <>
                  Ingresar al sistema
                  <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-slate-800/80 bg-slate-900/40 px-3.5 py-3">
            <ShieldCheck size={15} className="mt-0.5 shrink-0 text-emerald-400" />
            <p className="text-[11px] leading-relaxed text-textMuted">
              Tus datos están protegidos. Si no recordás tus credenciales, contactá al administrador del sistema.
            </p>
          </div>

          <p className="mt-8 text-center text-[10px] text-slate-600 lg:hidden">© {year} Mascotienda</p>
        </div>
      </section>
    </div>
  );
};

export default Login;
