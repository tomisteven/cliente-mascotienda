import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import {
  AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer
} from 'recharts';
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight,
  Boxes, ChevronRight, Clock, CreditCard, DollarSign, Globe, Landmark,
  Package, PackageX, Percent, Receipt, Share2, ShoppingCart, Sparkles,
  Store, TrendingUp, Wallet
} from 'lucide-react';
import toast from 'react-hot-toast';

const formatCurrency = (value) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0
  }).format(Number(value) || 0);

const formatNumber = (value) =>
  new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(Number(value) || 0);

const formatCompact = (value) =>
  new Intl.NumberFormat('es-AR', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(value) || 0);

const percentFormatter = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1
});

const formatPercent = (value) => `${percentFormatter.format(Number(value) || 0)}%`;

const pctChange = (current, previous) => {
  const actual = Number(current) || 0;
  const prev = Number(previous) || 0;
  if (prev === 0) return actual === 0 ? 0 : 100;
  return ((actual - prev) / prev) * 100;
};

const capitalize = (value = '') => value.charAt(0).toUpperCase() + value.slice(1);

const pluralize = (count, singular, plural) => {
  const value = Number(count) || 0;
  return `${formatNumber(value)} ${value === 1 ? singular : plural}`;
};

const unitLabel = (unit) => (!unit || unit === 'unidad' ? 'u.' : unit);

const EMPTY_TOTALS = { ventas: 0, facturacion: 0, costo: 0, ganancia: 0, ticketPromedio: 0, margen: 0 };

const TONES = {
  indigo: {
    icon: 'bg-indigo-500/15 text-indigo-400 ring-1 ring-inset ring-indigo-500/20',
    glow: 'from-indigo-500/25 to-purple-500/10'
  },
  emerald: {
    icon: 'bg-emerald-500/15 text-emerald-400 ring-1 ring-inset ring-emerald-500/20',
    glow: 'from-emerald-500/25 to-teal-500/10'
  },
  sky: {
    icon: 'bg-sky-500/15 text-sky-400 ring-1 ring-inset ring-sky-500/20',
    glow: 'from-sky-500/25 to-cyan-500/10'
  },
  amber: {
    icon: 'bg-amber-500/15 text-amber-400 ring-1 ring-inset ring-amber-500/20',
    glow: 'from-amber-500/25 to-orange-500/10'
  }
};

const PAYMENT_COLORS = {
  efectivo: '#34d399',
  tarjeta: '#818cf8',
  transferencia: '#fbbf24'
};

const PAYMENT_LABELS = {
  efectivo: 'Efectivo',
  tarjeta: 'Tarjeta',
  transferencia: 'Transferencia'
};

const PAYMENT_ICONS = {
  efectivo: Wallet,
  tarjeta: CreditCard,
  transferencia: Landmark
};

const PAYMENT_BADGES = {
  efectivo: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400',
  tarjeta: 'border-indigo-500/20 bg-indigo-500/10 text-indigo-400',
  transferencia: 'border-amber-500/20 bg-amber-500/10 text-amber-400'
};

const TOOLTIP_STYLE = {
  backgroundColor: '#0f172a',
  border: '1px solid #334155',
  borderRadius: '12px',
  boxShadow: '0 20px 45px -20px rgba(0,0,0,0.85)',
  fontSize: '12px'
};

const DeltaBadge = ({ value }) => {
  const flat = Math.abs(Number(value) || 0) < 0.05;
  const positive = (Number(value) || 0) >= 0;

  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-1 text-[10px] font-bold ${
        flat
          ? 'border-slate-700/60 bg-slate-800/60 text-slate-400'
          : positive
            ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
            : 'border-red-500/20 bg-red-500/10 text-red-400'
      }`}
    >
      {!flat && (positive ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />)}
      {flat ? '0%' : `${positive ? '+' : ''}${percentFormatter.format(Number(value) || 0)}%`}
    </span>
  );
};

const KpiCard = ({ icon, label, value, footer, delta, deltaLabel = 'vs ayer', tone = 'indigo' }) => {
  const palette = TONES[tone] || TONES.indigo;

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-800/80 bg-surface p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-slate-700/80 hover:shadow-xl hover:shadow-slate-950/40">
      <div className={`pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-gradient-to-br ${palette.glow} blur-2xl transition-opacity duration-300 group-hover:opacity-80`} />
      <div className="relative flex items-start justify-between gap-3">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${palette.icon}`}>
          {React.createElement(icon, { size: 20 })}
        </div>
        {delta !== undefined && <DeltaBadge value={delta} />}
      </div>
      <p className="relative mt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-textMuted">{label}</p>
      <p className="relative mt-1 truncate text-2xl font-extrabold tracking-tight text-textLight">{value}</p>
      <div className="relative mt-2 flex items-center justify-between gap-2 text-[11px]">
        <span className="truncate text-textMuted">{footer}</span>
        {delta !== undefined && <span className="shrink-0 text-slate-500">{deltaLabel}</span>}
      </div>
    </div>
  );
};

const Panel = ({ children, className = '' }) => (
  <div className={`rounded-2xl border border-slate-800/80 bg-surface ${className}`}>{children}</div>
);

const EmptyState = ({ icon, title, description }) => (
  <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/60 text-slate-500">
      {React.createElement(icon, { size: 19 })}
    </div>
    <p className="mt-3 text-sm font-semibold text-textLight">{title}</p>
    <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-textMuted">{description}</p>
  </div>
);

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const [summary, setSummary] = useState(null);
  const [globalStats, setGlobalStats] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [withoutMovement, setWithoutMovement] = useState({ total: 0, products: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('top');

  useEffect(() => {
    let cancelled = false;

    const fetchAll = async () => {
      try {
        const results = await Promise.allSettled([
          api.get('/reports/summary'),
          api.get('/products/low-stock'),
          api.get('/reports/global-stats'),
          api.get('/products/without-movement?months=3')
        ]);

        if (cancelled) return;

        const [summaryResult, lowStockResult, globalResult, withoutMovementResult] = results;

        if (summaryResult.status === 'fulfilled') {
          setSummary(summaryResult.value.data);
        } else {
          console.error('Error cargando resumen', summaryResult.reason);
        }

        if (lowStockResult.status === 'fulfilled') {
          setLowStock(Array.isArray(lowStockResult.value.data) ? lowStockResult.value.data : []);
        } else {
          console.error('Error cargando stock bajo', lowStockResult.reason);
        }

        if (globalResult.status === 'fulfilled') {
          setGlobalStats(globalResult.value.data);
        } else {
          console.error('Error cargando estadísticas globales', globalResult.reason);
        }

        if (withoutMovementResult.status === 'fulfilled') {
          setWithoutMovement(withoutMovementResult.value.data || { total: 0, products: [] });
        } else {
          console.error('Error cargando productos sin movimiento', withoutMovementResult.reason);
        }

        if (results.some((result) => result.status === 'rejected')) {
          toast.error('Algunos datos del panel no se pudieron cargar');
        }
      } catch (error) {
        console.error('Error cargando dashboard', error);
        if (!cancelled) toast.error('No se pudieron cargar los datos del panel');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchAll();
    return () => {
      cancelled = true;
    };
  }, []);

  const today = useMemo(() => new Date(), []);
  const todayLabel = useMemo(
    () => capitalize(today.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })),
    [today]
  );
  const currentMonthLabel = useMemo(
    () => capitalize(today.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })),
    [today]
  );

  const greeting = useMemo(() => {
    const hour = today.getHours();
    if (hour < 12) return 'Buenos días';
    if (hour < 19) return 'Buenas tardes';
    return 'Buenas noches';
  }, [today]);

  const todayStats = summary?.hoy || EMPTY_TOTALS;
  const yesterdayStats = summary?.ayer || EMPTY_TOTALS;
  const monthStats = summary?.mes || EMPTY_TOTALS;
  const previousMonthStats = summary?.mesAnterior || EMPTY_TOTALS;

  const inventory = globalStats?.productos || { total: 0, valorCoste: 0, valorVenta: 0, breakdown: [] };
  const inventoryMargin = inventory.valorVenta > 0
    ? ((inventory.valorVenta - inventory.valorCoste) / inventory.valorVenta) * 100
    : 0;

  const chartData = useMemo(
    () =>
      (summary?.ultimos7Dias || []).map((day) => {
        const date = new Date(`${day.fecha}T12:00:00`);
        return {
          ...day,
          dia: capitalize(date.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric' }))
        };
      }),
    [summary]
  );

  const last7Billing = chartData.reduce((acc, day) => acc + (Number(day.facturacion) || 0), 0);
  const last7Profit = chartData.reduce((acc, day) => acc + (Number(day.ganancia) || 0), 0);

  const payments = summary?.metodosPagoHoy || [];
  const paymentsTotal = payments.reduce((acc, payment) => acc + (Number(payment.total) || 0), 0);
  const paymentChartData = payments.length > 0
    ? payments.map((payment) => ({
        ...payment,
        name: PAYMENT_LABELS[payment._id] || payment._id
      }))
    : [{ name: 'Sin ventas', total: 1 }];

  const topProducts = summary?.topProducts || [];
  const maxTopRevenue = Math.max(...topProducts.map((product) => Number(product.ingresos) || 0), 1);
  const staleProducts = (withoutMovement?.products || []).slice(0, 5);
  const recentSales = summary?.ultimasVentas || [];

  const billingDelta = pctChange(todayStats.facturacion, yesterdayStats.facturacion);
  const profitDelta = pctChange(todayStats.ganancia, yesterdayStats.ganancia);
  const ticketDelta = pctChange(todayStats.ticketPromedio, yesterdayStats.ticketPromedio);
  const monthBillingDelta = pctChange(monthStats.facturacion, previousMonthStats.facturacion);

  const handleShareCatalog = () => {
    const url = `${window.location.origin}/catalogo`;
    navigator.clipboard.writeText(url);
    toast.success('Link del catálogo copiado');
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-16 w-72 animate-pulse rounded-2xl bg-slate-800/50" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-40 animate-pulse rounded-2xl border border-slate-800/60 bg-surface" />
          ))}
        </div>
        <div className="h-36 animate-pulse rounded-2xl border border-slate-800/60 bg-surface" />
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="h-96 animate-pulse rounded-2xl border border-slate-800/60 bg-surface xl:col-span-2" />
          <div className="h-96 animate-pulse rounded-2xl border border-slate-800/60 bg-surface" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-400">
            <Sparkles size={13} />
            Panel de control
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-textLight md:text-3xl">
            {greeting}{user?.nombre ? `, ${user.nombre.split(' ')[0]}` : ''} 👋
          </h1>
          <p className="mt-1 text-sm text-textMuted">{todayLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/products"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700/60 bg-white/5 px-3.5 py-2.5 text-sm font-medium text-textLight transition-colors hover:bg-white/10"
          >
            <Package size={16} className="text-slate-400" />
            Productos
          </Link>
          <Link
            to="/catalogo"
            target="_blank"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700/60 bg-white/5 px-3.5 py-2.5 text-sm font-medium text-textLight transition-colors hover:bg-white/10"
          >
            <Globe size={16} className="text-slate-400" />
            Catálogo
          </Link>
          <button
            type="button"
            onClick={handleShareCatalog}
            title="Copiar link del catálogo"
            className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-slate-700/60 bg-white/5 text-slate-400 transition-colors hover:bg-white/10 hover:text-textLight"
          >
            <Share2 size={16} />
          </button>
          <Link
            to="/pos"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition-all hover:from-indigo-600 hover:to-violet-700"
          >
            <ShoppingCart size={16} />
            Nueva venta
          </Link>
        </div>
      </div>

      {/* KPIs principales */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={DollarSign}
          label="Facturación de hoy"
          value={formatCurrency(todayStats.facturacion)}
          footer={pluralize(todayStats.ventas, 'venta registrada', 'ventas registradas')}
          delta={billingDelta}
          tone="indigo"
        />
        <KpiCard
          icon={TrendingUp}
          label="Ganancia de hoy"
          value={formatCurrency(todayStats.ganancia)}
          footer={`Margen del ${formatPercent(todayStats.margen)}`}
          delta={profitDelta}
          tone="emerald"
        />
        <KpiCard
          icon={Receipt}
          label="Ticket promedio"
          value={formatCurrency(todayStats.ticketPromedio)}
          footer={`Sobre ${pluralize(todayStats.ventas, 'ticket', 'tickets')}`}
          delta={ticketDelta}
          tone="sky"
        />
        <KpiCard
          icon={AlertTriangle}
          label="Stock en alerta"
          value={formatNumber(lowStock.length)}
          footer={`de ${formatNumber(inventory.total)} productos activos`}
          tone="amber"
        />
      </div>

      {/* Resumen del mes */}
      <div className="relative overflow-hidden rounded-2xl border border-indigo-500/15 bg-gradient-to-br from-indigo-950/60 via-surface to-surface p-5 md:p-6">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 ring-1 ring-inset ring-indigo-500/20">
              <Activity size={18} />
            </div>
            <div>
              <p className="text-sm font-bold text-textLight">Resumen de {currentMonthLabel}</p>
              <p className="text-[11px] text-textMuted">Rendimiento acumulado del mes en curso</p>
            </div>
          </div>
          <span
            className={`inline-flex w-fit items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold ${
              monthBillingDelta >= 0
                ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                : 'border-red-500/20 bg-red-500/10 text-red-400'
            }`}
          >
            {monthBillingDelta >= 0 ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
            {percentFormatter.format(Math.abs(monthBillingDelta))}% vs período anterior
          </span>
        </div>

        <div className="relative mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-white/5 bg-slate-950/30 p-3.5">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-textMuted">
              <Wallet size={13} className="text-indigo-400" />
              Facturación
            </div>
            <p className="mt-1.5 text-lg font-extrabold text-textLight">{formatCurrency(monthStats.facturacion)}</p>
          </div>
          <div className="rounded-xl border border-white/5 bg-slate-950/30 p-3.5">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-textMuted">
              <TrendingUp size={13} className="text-emerald-400" />
              Ganancia
            </div>
            <p className="mt-1.5 text-lg font-extrabold text-textLight">{formatCurrency(monthStats.ganancia)}</p>
          </div>
          <div className="rounded-xl border border-white/5 bg-slate-950/30 p-3.5">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-textMuted">
              <Percent size={13} className="text-sky-400" />
              Margen
            </div>
            <p className="mt-1.5 text-lg font-extrabold text-textLight">{formatPercent(monthStats.margen)}</p>
          </div>
          <div className="rounded-xl border border-white/5 bg-slate-950/30 p-3.5">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-textMuted">
              <Receipt size={13} className="text-amber-400" />
              Tickets
            </div>
            <p className="mt-1.5 text-lg font-extrabold text-textLight">{formatNumber(monthStats.ventas)}</p>
          </div>
        </div>
      </div>

      {/* Evolución y medios de pago */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel className="p-5 md:p-6 xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-textLight">Rendimiento de los últimos 7 días</h2>
              <p className="mt-0.5 text-xs text-textMuted">Facturación y ganancia neta diaria</p>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-textMuted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-indigo-400" />
                Facturación
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Ganancia
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-5 border-b border-slate-800/70 pb-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-textMuted">Últimos 7 días</p>
              <p className="mt-0.5 text-lg font-extrabold text-textLight">{formatCurrency(last7Billing)}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-textMuted">Ganancia acumulada</p>
              <p className="mt-0.5 text-lg font-extrabold text-emerald-400">{formatCurrency(last7Profit)}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-textMuted">Promedio diario</p>
              <p className="mt-0.5 text-lg font-extrabold text-textLight">{formatCurrency(last7Billing / 7)}</p>
            </div>
          </div>

          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 4, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashboardBilling" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#818cf8" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#818cf8" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="dashboardProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#34d399" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis
                  dataKey="dia"
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  dy={8}
                />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `$${formatCompact(value)}`}
                />
                <RechartsTooltip
                  contentStyle={TOOLTIP_STYLE}
                  labelStyle={{ color: '#94a3b8', fontSize: 12, fontWeight: 600 }}
                  formatter={(value, name) => [formatCurrency(value), name]}
                  cursor={{ stroke: '#334155', strokeDasharray: '4 4' }}
                />
                <Area
                  type="monotone"
                  dataKey="facturacion"
                  name="Facturación"
                  stroke="#818cf8"
                  strokeWidth={2.5}
                  fill="url(#dashboardBilling)"
                  activeDot={{ r: 4, strokeWidth: 0, fill: '#a5b4fc' }}
                />
                <Area
                  type="monotone"
                  dataKey="ganancia"
                  name="Ganancia"
                  stroke="#34d399"
                  strokeWidth={2}
                  fill="url(#dashboardProfit)"
                  activeDot={{ r: 4, strokeWidth: 0, fill: '#6ee7b7' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel className="flex flex-col p-5 md:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-textLight">Medios de pago</h2>
              <p className="mt-0.5 text-xs text-textMuted">Distribución de la facturación de hoy</p>
            </div>
            <span className="rounded-full border border-slate-700/60 bg-slate-800/50 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-textMuted">
              Hoy
            </span>
          </div>

          <div className="relative mx-auto mt-3 h-48 w-full max-w-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentChartData}
                  dataKey="total"
                  nameKey="name"
                  innerRadius={62}
                  outerRadius={86}
                  paddingAngle={payments.length > 1 ? 4 : 0}
                  stroke="none"
                >
                  {payments.length > 0 ? (
                    payments.map((payment) => (
                      <Cell key={payment._id} fill={PAYMENT_COLORS[payment._id] || '#64748b'} />
                    ))
                  ) : (
                    <Cell fill="#1e293b" />
                  )}
                </Pie>
                {payments.length > 0 && (
                  <RechartsTooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(value, name) => [formatCurrency(value), name]}
                  />
                )}
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-textMuted">Total hoy</span>
              <span className="mt-0.5 text-xl font-extrabold text-textLight">{formatCurrency(paymentsTotal)}</span>
              <span className="text-[10px] text-textMuted">{pluralize(todayStats.ventas, 'ticket', 'tickets')}</span>
            </div>
          </div>

          <div className="mt-3 space-y-3">
            {payments.length === 0 ? (
              <p className="py-4 text-center text-xs text-textMuted">Todavía no hay ventas registradas hoy.</p>
            ) : (
              payments.map((payment) => {
                const Icon = PAYMENT_ICONS[payment._id] || Wallet;
                const percentage = paymentsTotal > 0 ? ((Number(payment.total) || 0) / paymentsTotal) * 100 : 0;
                return (
                  <div key={payment._id} className="flex items-center gap-3">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: `${PAYMENT_COLORS[payment._id] || '#64748b'}18`,
                        color: PAYMENT_COLORS[payment._id] || '#64748b'
                      }}
                    >
                      <Icon size={14} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-textLight">
                          {PAYMENT_LABELS[payment._id] || payment._id}
                        </span>
                        <span className="text-xs font-bold text-textLight">{formatCurrency(payment.total)}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${percentage}%`,
                              backgroundColor: PAYMENT_COLORS[payment._id] || '#64748b'
                            }}
                          />
                        </div>
                        <span className="w-9 text-right text-[10px] text-textMuted">{formatNumber(Math.round(percentage))}%</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Panel>
      </div>

      {/* Productos e inventario */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel className="p-5 md:p-6 xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-textLight">Productos destacados</h2>
              <p className="mt-0.5 text-xs text-textMuted">Ranking por ingresos generados</p>
            </div>
            <div className="flex rounded-lg border border-slate-800 bg-slate-900/60 p-1">
              <button
                type="button"
                onClick={() => setActiveTab('top')}
                className={`rounded-md px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                  activeTab === 'top' ? 'bg-indigo-500/15 text-indigo-400' : 'text-textMuted hover:text-textLight'
                }`}
              >
                Más vendidos
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('stale')}
                className={`rounded-md px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                  activeTab === 'stale' ? 'bg-amber-500/15 text-amber-400' : 'text-textMuted hover:text-textLight'
                }`}
              >
                Sin movimiento
              </button>
            </div>
          </div>

          <div className="mt-5">
            {activeTab === 'top' ? (
              topProducts.length > 0 ? (
                <div className="space-y-4">
                  {topProducts.map((product, index) => {
                    const width = Math.max(6, ((Number(product.ingresos) || 0) / maxTopRevenue) * 100);
                    const quantity = Number(product.cantidad) || 0;
                    const kilos = Number(product.kilos) || 0;

                    return (
                      <div key={product._id || product.nombre} className="flex items-start gap-3">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                            index === 0
                              ? 'bg-amber-500/15 text-amber-400'
                              : index === 1
                                ? 'bg-slate-400/15 text-slate-300'
                                : index === 2
                                  ? 'bg-orange-600/15 text-orange-500'
                                  : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {index + 1}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-3">
                            <p className="truncate text-sm font-semibold text-textLight">{product.nombre}</p>
                            <p className="shrink-0 text-sm font-bold text-textLight">{formatCurrency(product.ingresos)}</p>
                          </div>
                          <div className="mt-0.5 flex items-center justify-between gap-3 text-[10px] text-textMuted">
                            <span className="truncate font-mono uppercase tracking-wide">{product.sku || 'Sin SKU'}</span>
                            <span className="shrink-0">
                              {quantity > 0 && `${formatNumber(quantity)} u.`}
                              {quantity > 0 && kilos > 0 && ' · '}
                              {kilos > 0 && `${formatNumber(kilos)} kg`}
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-400"
                              style={{ width: `${width}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  icon={ShoppingCart}
                  title="Sin ventas hoy"
                  description="Cuando se registren ventas, acá vas a ver el ranking de productos."
                />
              )
            ) : staleProducts.length > 0 ? (
              <div className="space-y-2">
                {staleProducts.map((product) => (
                  <div
                    key={product._id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/60 bg-slate-900/30 px-3 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
                        <PackageX size={15} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-textLight">{product.nombre}</p>
                        <p className="truncate text-[10px] text-textMuted">
                          {formatNumber(product.stock)} {unitLabel(product.unidadMedida)} en stock
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md bg-slate-800 px-2 py-1 text-[10px] font-bold text-slate-300">
                      {formatCurrency((Number(product.stock) || 0) * (Number(product.precioCompra) || 0))}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Package}
                title="Todo se está moviendo"
                description="No hay productos sin ventas en los últimos 3 meses."
              />
            )}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-800/60 pt-3">
            <span className="text-[11px] text-textMuted">
              {activeTab === 'top'
                ? `${pluralize(topProducts.length, 'producto', 'productos')} en el ranking`
                : `${pluralize(withoutMovement?.total || 0, 'producto', 'productos')} sin movimiento`}
            </span>
            <Link
              to={activeTab === 'top' ? '/rventas' : '/products'}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 transition-colors hover:text-indigo-300"
            >
              Ver más <ChevronRight size={13} />
            </Link>
          </div>
        </Panel>

        <Panel className="flex flex-col p-5 md:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-textLight">Salud del inventario</h2>
              <p className="mt-0.5 text-xs text-textMuted">Valor y alertas del stock actual</p>
            </div>
            <Link
              to="/products"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/60 bg-white/5 text-slate-400 transition-colors hover:text-textLight"
              title="Gestionar productos"
            >
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-slate-800/60 bg-slate-900/30 p-3">
              <p className="text-[9px] font-bold uppercase tracking-wider text-textMuted">Productos</p>
              <p className="mt-1 flex items-center gap-1.5 text-lg font-extrabold text-textLight">
                <Boxes size={15} className="text-sky-400" />
                {formatNumber(inventory.total)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800/60 bg-slate-900/30 p-3">
              <p className="text-[9px] font-bold uppercase tracking-wider text-textMuted">Margen potencial</p>
              <p className="mt-1 flex items-center gap-1.5 text-lg font-extrabold text-emerald-400">
                <Percent size={15} />
                {formatPercent(inventoryMargin)}
              </p>
            </div>
            <div className="col-span-2 rounded-xl border border-slate-800/60 bg-slate-900/30 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[9px] font-bold uppercase tracking-wider text-textMuted">Valor a costo</p>
                <p className="text-[9px] font-bold uppercase tracking-wider text-textMuted">Valor de venta</p>
              </div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <p className="text-sm font-extrabold text-textLight">{formatCurrency(inventory.valorCoste)}</p>
                <p className="text-sm font-extrabold text-indigo-400">{formatCurrency(inventory.valorVenta)}</p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-slate-800/60 pt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-textMuted">Reposición urgente</p>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                lowStock.length > 0 ? 'bg-amber-500/10 text-amber-400' : 'bg-emerald-500/10 text-emerald-400'
              }`}
            >
              {formatNumber(lowStock.length)}
            </span>
          </div>

          <div className="mt-2 flex-1 space-y-1">
            {lowStock.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                  <Package size={18} />
                </div>
                <p className="mt-2 text-xs font-semibold text-textLight">Stock en orden</p>
                <p className="text-[10px] text-textMuted">Ningún producto está bajo el mínimo.</p>
              </div>
            ) : (
              lowStock.slice(0, 4).map((product) => (
                <div
                  key={product._id}
                  className="flex items-center justify-between gap-3 rounded-lg px-1 py-2 transition-colors hover:bg-slate-800/30"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-textLight">{product.nombre}</p>
                    <p className="truncate text-[10px] text-textMuted">
                      Mínimo: {formatNumber(product.stockMinimo)} {unitLabel(product.unidadMedida)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-1 text-[10px] font-bold ${
                      Number(product.stock) <= 0
                        ? 'bg-red-500/10 text-red-400'
                        : 'bg-amber-500/10 text-amber-400'
                    }`}
                  >
                    {formatNumber(product.stock)} {unitLabel(product.unidadMedida)}
                  </span>
                </div>
              ))
            )}
          </div>

          <Link
            to="/stock"
            className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700/60 bg-white/5 py-2.5 text-xs font-semibold text-textLight transition-colors hover:bg-white/10"
          >
            <Store size={13} className="text-slate-400" />
            Gestionar inventario
          </Link>
        </Panel>
      </div>

      {/* Últimas ventas */}
      <Panel className="p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800/70 text-slate-400">
              <Clock size={16} />
            </div>
            <div>
              <h2 className="text-base font-bold text-textLight">Últimas ventas</h2>
              <p className="text-xs text-textMuted">Movimientos más recientes del punto de venta</p>
            </div>
          </div>
          <Link
            to="/sales"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/60 bg-white/5 px-3 py-2 text-xs font-semibold text-textLight transition-colors hover:bg-white/10"
          >
            Ver historial <ArrowRight size={13} />
          </Link>
        </div>

        {recentSales.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="Todavía no hay ventas"
            description="Las ventas confirmadas van a aparecer en esta sección."
          />
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] uppercase tracking-wider text-textMuted">
                  <th className="pb-3 text-left font-semibold">Ticket</th>
                  <th className="pb-3 text-left font-semibold">Cajero</th>
                  <th className="pb-3 text-left font-semibold">Método de pago</th>
                  <th className="pb-3 text-right font-semibold">Hora</th>
                  <th className="pb-3 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {recentSales.map((sale) => {
                  const PaymentIcon = PAYMENT_ICONS[sale.metodoPago] || Wallet;
                  return (
                    <tr key={sale._id} className="group transition-colors hover:bg-slate-800/20">
                      <td className="py-3.5">
                        <span className="rounded-md border border-slate-700/50 bg-slate-800/60 px-2 py-1 font-mono text-[11px] font-bold text-textLight">
                          {sale.numeroTicket}
                        </span>
                      </td>
                      <td className="py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-[10px] font-bold text-white">
                            {(sale.empleado?.nombre || '?').charAt(0).toUpperCase()}
                          </div>
                          <span className="text-xs text-textLight">{sale.empleado?.nombre || 'Sin asignar'}</span>
                        </div>
                      </td>
                      <td className="py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-semibold capitalize ${
                            PAYMENT_BADGES[sale.metodoPago] || 'border-slate-700 bg-slate-800 text-slate-300'
                          }`}
                        >
                          <PaymentIcon size={11} />
                          {PAYMENT_LABELS[sale.metodoPago] || sale.metodoPago}
                        </span>
                      </td>
                      <td className="py-3.5 text-right text-xs text-textMuted">
                        {new Date(sale.fecha).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
                        <span className="mx-1 text-slate-600">·</span>
                        <span className="text-slate-600">
                          {new Date(sale.fecha).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })}
                        </span>
                      </td>
                      <td className="py-3.5 text-right text-sm font-bold text-textLight">
                        {formatCurrency(sale.totalFinal)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="flex items-center justify-center gap-1.5 pb-2 text-[10px] text-slate-600">
        <Sparkles size={11} />
        Mascotienda · Panel actualizado en tiempo real
      </div>
    </div>
  );
};

export default Dashboard;
