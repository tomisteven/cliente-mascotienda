import React, { useState, useEffect, useContext, useCallback, useMemo, useRef } from 'react';
import api from '../api/axios';
import { useDebounce } from '../hooks/useDebounce';
import { AuthContext } from '../context/AuthContext';
import {
  History, Search, Ban, Printer, X, Download, CalendarDays, Wallet,
  TrendingUp, Receipt, ChevronLeft, ChevronRight, RotateCw, CreditCard,
  Landmark, Banknote, CheckCircle2
} from 'lucide-react';
import toast from 'react-hot-toast';

const formatCurrency = (val) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(Number(val) || 0);

const formatStock = (val) =>
  new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(Number(val) || 0);

const PAYMENT_META = {
  efectivo: { label: 'Efectivo', icon: Banknote, tone: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400' },
  tarjeta: { label: 'Tarjeta', icon: CreditCard, tone: 'border-indigo-500/25 bg-indigo-500/10 text-indigo-300' },
  transferencia: { label: 'Transfer.', icon: Landmark, tone: 'border-sky-500/25 bg-sky-500/10 text-sky-300' }
};

const EMPTY_SUMMARY = { totalVentas: 0, completadas: 0, anuladas: 0, totalFacturado: 0, ticketPromedio: 0 };

const PRESETS = [
  { id: 'today', label: 'Hoy' },
  { id: 'yesterday', label: 'Ayer' },
  { id: 'week', label: '7 días' },
  { id: 'month', label: 'Este mes' },
  { id: 'all', label: 'Todo' }
];

const toDateInput = (date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

const addDays = (date, days) => {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
};

const getEmployeeName = (empleado) =>
  (typeof empleado === 'string' ? empleado : empleado?.nombre) || 'Desconocido';

const formatSaleDate = (fecha) =>
  new Date(fecha).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });

const formatSaleTime = (fecha) =>
  new Date(fecha).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });

const escapeCSV = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;

const StatCard = ({ icon, label, value, iconTone, valueTone = 'text-textLight' }) => (
  <div className="flex items-center gap-2.5 rounded-xl border border-slate-800/80 bg-surface px-3 py-2.5">
    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconTone}`}>
      {React.createElement(icon, { size: 15 })}
    </div>
    <div className="min-w-0">
      <p className="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">{label}</p>
      <p className={`truncate text-sm font-bold ${valueTone}`}>{value}</p>
    </div>
  </div>
);

const Sales = () => {
  const { user } = useContext(AuthContext);

  const [sales, setSales] = useState([]);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);

  // Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [estado, setEstado] = useState('');
  const [metodoPago, setMetodoPago] = useState('');
  const [activePreset, setActivePreset] = useState('all');

  // Paginación
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);

  // Detalle / impresión / exportación
  const [selectedSale, setSelectedSale] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const abortRef = useRef(null);

  const buildFilters = useCallback((overrides = {}) => {
    const values = {
      q: debouncedSearch.trim(),
      startDate,
      endDate,
      estado,
      metodoPago,
      ...overrides
    };
    const params = new URLSearchParams();
    Object.entries(values).forEach(([key, value]) => {
      if (value !== '' && value !== undefined && value !== null) {
        params.set(key, String(value));
      }
    });
    return params.toString();
  }, [debouncedSearch, startDate, endDate, estado, metodoPago]);

  const buildParams = useCallback(() => {
    const params = new URLSearchParams(buildFilters());
    params.set('page', String(page));
    params.set('limit', String(limit));
    return params.toString();
  }, [buildFilters, page, limit]);

  const fetchSales = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);

    try {
      const res = await api.get(`/sales/history?${buildParams()}`, { signal: controller.signal });
      setSales(res.data.sales);
      setSummary(res.data.summary);
      setPagination(res.data.pagination);

      if (res.data.sales.length === 0 && page > 1 && res.data.pagination.total > 0) {
        setPage(res.data.pagination.pages);
      }
    } catch (error) {
      if (error.code !== 'ERR_CANCELED' && error.name !== 'CanceledError') {
        toast.error('Error al obtener las ventas');
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [buildParams, page]);

  useEffect(() => {
    fetchSales();
  }, [fetchSales]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const hasFilters = Boolean(searchTerm || startDate || endDate || estado || metodoPago);

  const applyPreset = (preset) => {
    const now = new Date();
    let from = '';
    let to = '';

    if (preset === 'today') {
      from = toDateInput(now);
      to = from;
    } else if (preset === 'yesterday') {
      from = toDateInput(addDays(now, -1));
      to = from;
    } else if (preset === 'week') {
      from = toDateInput(addDays(now, -6));
      to = toDateInput(now);
    } else if (preset === 'month') {
      from = toDateInput(new Date(now.getFullYear(), now.getMonth(), 1));
      to = toDateInput(now);
    }

    setActivePreset(preset);
    setStartDate(from);
    setEndDate(to);
    setPage(1);
  };

  const resetFilters = () => {
    setSearchTerm('');
    setStartDate('');
    setEndDate('');
    setEstado('');
    setMetodoPago('');
    setActivePreset('all');
    setPage(1);
  };

  const openSale = async (sale, autoPrint = false) => {
    setDetailLoading(true);
    try {
      const { data } = await api.get(`/sales/${sale._id}`);
      setSelectedSale(data);
      if (autoPrint) {
        setTimeout(() => window.print(), 250);
      }
    } catch {
      toast.error('No se pudo cargar el ticket');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleAnular = async (sale) => {
    if (!window.confirm(`¿Anular el ticket ${sale.numeroTicket}? Se repondrá el stock de los productos.`)) {
      return;
    }
    try {
      await api.patch(`/sales/${sale._id}/anular`);
      toast.success('Venta anulada y stock repuesto');
      setSelectedSale(null);
      fetchSales();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al anular la venta');
    }
  };

  const exportToCSV = async () => {
    setExporting(true);
    try {
      const { data: rows } = await api.get(`/sales/export?${buildFilters()}`);

      if (rows.length === 0) {
        toast.error('No hay ventas para exportar');
        return;
      }

      const header = 'Ticket,Fecha,Hora,Empleado,Metodo Pago,Items,Subtotal,Descuento (%),Total,Estado';
      const lines = rows.map((s) => [
        escapeCSV(s.numeroTicket),
        escapeCSV(formatSaleDate(s.fecha)),
        escapeCSV(formatSaleTime(s.fecha)),
        escapeCSV(getEmployeeName(s.empleado)),
        escapeCSV(s.metodoPago),
        escapeCSV(s.itemsCount),
        s.subtotal || 0,
        s.descuento || 0,
        s.totalFinal || 0,
        escapeCSV(s.estado)
      ].join(','));

      const csv = `\uFEFF${[header, ...lines].join('\n')}`;
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `historial_ventas_${toDateInput(new Date())}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success(`${rows.length} ventas exportadas`);
    } catch {
      toast.error('Error al exportar las ventas');
    } finally {
      setExporting(false);
    }
  };

  const pageNumbers = useMemo(() => {
    const totalPages = pagination.pages;
    if (totalPages <= 1) return [1];
    const values = new Set([1, totalPages, page, page - 1, page + 1]);
    return [...values].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);
  }, [page, pagination.pages]);

  const rangeFrom = pagination.total === 0 ? 0 : (page - 1) * limit + 1;
  const rangeTo = Math.min(page * limit, pagination.total);

  return (
    <div className="flex h-full flex-col gap-4">
      {/* Encabezado */}
      <div className="flex shrink-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/20">
            <History size={21} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-2xl font-bold tracking-tight text-textLight sm:text-3xl">Ventas</h1>
              {!loading && (
                <span className="rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-bold text-indigo-300">
                  {pagination.total}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-textMuted sm:text-sm">Historial de tickets, cobros y anulaciones</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchSales}
            disabled={loading}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-800/60 px-3.5 text-xs font-semibold text-textMuted transition-colors hover:border-slate-600 hover:text-textLight disabled:opacity-50 sm:flex-none"
            title="Actualizar"
          >
            <RotateCw size={15} className={loading ? 'animate-spin text-indigo-400' : 'text-indigo-400'} />
            Actualizar
          </button>
          <button
            onClick={exportToCSV}
            disabled={exporting || pagination.total === 0}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-800/60 px-3.5 text-xs font-semibold text-textMuted transition-colors hover:border-slate-600 hover:text-textLight disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
            title="Exportar todas las ventas filtradas a Excel/CSV"
          >
            {exporting ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-emerald-400/30 border-t-emerald-400" />
            ) : (
              <Download size={15} className="text-emerald-400" />
            )}
            Exportar
          </button>
        </div>
      </div>

      {/* Resumen del período */}
      <div className="grid shrink-0 grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatCard
          icon={Wallet}
          label="Facturado"
          value={formatCurrency(summary.totalFacturado)}
          iconTone="bg-emerald-500/10 text-emerald-400"
        />
        <StatCard
          icon={Receipt}
          label="Ventas"
          value={summary.completadas}
          iconTone="bg-indigo-500/10 text-indigo-300"
        />
        <StatCard
          icon={TrendingUp}
          label="Ticket promedio"
          value={formatCurrency(summary.ticketPromedio)}
          iconTone="bg-sky-500/10 text-sky-300"
        />
        <StatCard
          icon={Ban}
          label="Anuladas"
          value={summary.anuladas}
          iconTone="bg-red-500/10 text-red-400"
          valueTone={summary.anuladas > 0 ? 'text-red-400' : 'text-textLight'}
        />
      </div>

      {/* Filtros */}
      <div className="shrink-0 rounded-2xl border border-slate-800/80 bg-surface p-3 sm:p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
            <input
              type="text"
              placeholder="Buscar por número de ticket..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
              className="h-10 w-full rounded-xl border border-slate-700/80 bg-background pl-9 pr-9 text-sm text-textLight placeholder:text-slate-600 transition-colors focus:border-indigo-500/60 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {searchTerm && (
              <button
                onClick={() => { setSearchTerm(''); setPage(1); }}
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-800 hover:text-textLight"
                title="Limpiar búsqueda"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <select
              value={estado}
              onChange={(e) => { setEstado(e.target.value); setPage(1); }}
              className="h-10 rounded-xl border border-slate-700/80 bg-background px-2.5 text-xs font-medium text-textLight focus:border-indigo-500/60 focus:outline-none"
              title="Filtrar por estado"
            >
              <option value="">Todos los estados</option>
              <option value="completada">Completadas</option>
              <option value="anulada">Anuladas</option>
            </select>
            <select
              value={metodoPago}
              onChange={(e) => { setMetodoPago(e.target.value); setPage(1); }}
              className="h-10 rounded-xl border border-slate-700/80 bg-background px-2.5 text-xs font-medium text-textLight focus:border-indigo-500/60 focus:outline-none"
              title="Filtrar por método de pago"
            >
              <option value="">Todos los pagos</option>
              <option value="efectivo">Efectivo</option>
              <option value="tarjeta">Tarjeta</option>
              <option value="transferencia">Transferencia</option>
            </select>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-lg border border-slate-800 bg-slate-900/40 p-1">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => applyPreset(preset.id)}
                className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                  activePreset === preset.id
                    ? 'bg-primary text-white shadow-sm shadow-primary/25'
                    : 'text-textMuted hover:bg-slate-800 hover:text-textLight'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <CalendarDays size={14} className="shrink-0 text-slate-500" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => { setStartDate(e.target.value); setActivePreset('custom'); setPage(1); }}
              className="h-9 rounded-lg border border-slate-700/80 bg-background px-2 text-[11px] text-textLight focus:border-indigo-500/60 focus:outline-none"
              title="Desde"
            />
            <span className="text-[11px] text-slate-500">—</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => { setEndDate(e.target.value); setActivePreset('custom'); setPage(1); }}
              className="h-9 rounded-lg border border-slate-700/80 bg-background px-2 text-[11px] text-textLight focus:border-indigo-500/60 focus:outline-none"
              title="Hasta"
            />
            {(hasFilters || activePreset !== 'all') && (
              <button
                onClick={resetFilters}
                className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-slate-400 transition-colors hover:bg-slate-800 hover:text-textLight"
                title="Limpiar filtros"
              >
                <X size={12} />
                Limpiar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabla */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-800/80 bg-surface">
        <div className="custom-scrollbar flex-1 overflow-auto">
          <table className="w-full min-w-[600px] table-fixed border-collapse text-left text-sm text-textLight md:min-w-0">
            <thead className="sticky top-0 z-10 bg-slate-900/95 text-[10px] uppercase tracking-[0.14em] text-slate-500 backdrop-blur">
              <tr className="border-b border-slate-800">
                <th className="w-[122px] px-2.5 py-3.5 sm:pl-4">Ticket</th>
                <th className="w-[114px] px-2.5 py-3.5">Fecha</th>
                <th className="hidden px-2.5 py-3.5 lg:table-cell">Empleado</th>
                <th className="w-[96px] px-2.5 py-3.5">Pago</th>
                <th className="w-[98px] px-2.5 py-3.5 text-right">Total</th>
                <th className="w-[90px] px-2.5 py-3.5 text-center">Estado</th>
                <th className="w-[82px] px-2.5 py-3.5 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="p-0">
                    <div className="divide-y divide-slate-800/70">
                      {Array.from({ length: 7 }).map((_, i) => (
                        <div key={i} className="flex items-center gap-3 px-4 py-3">
                          <div className="h-8 w-8 shrink-0 animate-pulse rounded-lg bg-slate-800" />
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="h-3 w-1/4 animate-pulse rounded bg-slate-800" />
                            <div className="h-2 w-1/6 animate-pulse rounded bg-slate-800/70" />
                          </div>
                          <div className="hidden h-4 w-24 animate-pulse rounded bg-slate-800 sm:block" />
                          <div className="h-5 w-20 animate-pulse rounded-md bg-slate-800" />
                          <div className="h-4 w-16 animate-pulse rounded bg-slate-800" />
                        </div>
                      ))}
                    </div>
                  </td>
                </tr>
              ) : sales.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-4 py-16">
                    <div className="flex flex-col items-center text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/60 text-slate-600">
                        <History size={24} />
                      </div>
                      <p className="mt-3 text-sm font-semibold text-textLight">No se encontraron ventas</p>
                      <p className="mt-1 max-w-xs text-xs leading-relaxed text-textMuted">
                        Probá con otro período, ticket o método de pago.
                      </p>
                      {hasFilters && (
                        <button
                          onClick={resetFilters}
                          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-indigo-600"
                        >
                          <RotateCw size={13} />
                          Limpiar filtros
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                sales.map((sale) => {
                  const isCancelled = sale.estado === 'anulada';
                  const payment = PAYMENT_META[sale.metodoPago] || {
                    label: sale.metodoPago,
                    icon: Banknote,
                    tone: 'border-slate-700 bg-slate-800/60 text-textMuted'
                  };
                  const PaymentIcon = payment.icon;

                  return (
                    <tr
                      key={sale._id}
                      onClick={() => openSale(sale)}
                      className="group cursor-pointer border-b border-slate-800/70 transition-colors last:border-0 hover:bg-slate-800/40"
                    >
                      <td className="px-2.5 py-2.5 sm:pl-4">
                        <div className="flex items-center gap-2">
                          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                            isCancelled
                              ? 'border-red-500/20 bg-red-500/10 text-red-400'
                              : 'border-indigo-500/20 bg-indigo-500/10 text-indigo-300'
                          }`}>
                            <Receipt size={14} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-mono text-[12px] font-bold text-indigo-300">{sale.numeroTicket}</p>
                            <p className="text-[10px] text-slate-500">
                              {sale.itemsCount} {sale.itemsCount === 1 ? 'ítem' : 'ítems'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-2.5 py-2.5">
                        <p className="text-[12px] font-medium text-textLight">{formatSaleDate(sale.fecha)}</p>
                        <p className="text-[10px] text-slate-500">{formatSaleTime(sale.fecha)}</p>
                      </td>

                      <td className="hidden px-2.5 py-2.5 lg:table-cell">
                        <div className="flex items-center gap-2">
                          <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                            isCancelled ? 'bg-slate-800 text-slate-400' : 'bg-indigo-500/15 text-indigo-300'
                          }`}>
                            {getEmployeeName(sale.empleado).charAt(0).toUpperCase()}
                          </span>
                          <span className="truncate text-[12px] text-textMuted">{getEmployeeName(sale.empleado)}</span>
                        </div>
                      </td>

                      <td className="px-2.5 py-2.5">
                        <span className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-1 text-[10px] font-semibold ${payment.tone}`}>
                          <PaymentIcon size={11} />
                          {payment.label}
                        </span>
                      </td>

                      <td className="px-2.5 py-2.5 text-right">
                        <p className={`text-[13px] font-bold ${isCancelled ? 'text-slate-500 line-through' : 'text-textLight'}`}>
                          {formatCurrency(sale.totalFinal)}
                        </p>
                        {sale.descuento > 0 && (
                          <p className="text-[10px] text-amber-400">-{sale.descuento}%</p>
                        )}
                      </td>

                      <td className="px-2.5 py-2.5 text-center">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-bold ${
                          isCancelled
                            ? 'border-red-500/25 bg-red-500/10 text-red-400'
                            : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400'
                        }`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${isCancelled ? 'bg-red-400' : 'bg-emerald-400'}`} />
                          {isCancelled ? 'Anulada' : 'Completada'}
                        </span>
                      </td>

                      <td className="px-2.5 py-2.5">
                        <div className="flex items-center justify-center gap-0.5">
                          <button
                            onClick={(e) => { e.stopPropagation(); openSale(sale, true); }}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-700/60 hover:text-textLight"
                            title="Reimprimir ticket"
                          >
                            <Printer size={14} />
                          </button>
                          {user?.rol === 'admin' && sale.estado === 'completada' && (
                            <button
                              onClick={(e) => { e.stopPropagation(); handleAnular(sale); }}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-500/10 hover:text-red-400"
                              title="Anular venta"
                            >
                              <Ban size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {!loading && pagination.total > 0 && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 px-3 py-2.5 text-[11px] text-textMuted">
            <div className="flex items-center gap-2">
              <span>Mostrando <b className="text-textLight">{rangeFrom}</b>–<b className="text-textLight">{rangeTo}</b> de <b className="text-textLight">{pagination.total}</b></span>
              <select
                value={limit}
                onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                className="h-7 rounded-md border border-slate-700/80 bg-background px-1.5 text-[11px] text-textLight focus:border-indigo-500/60 focus:outline-none"
                title="Registros por página"
              >
                <option value={10}>10 / pág.</option>
                <option value={25}>25 / pág.</option>
                <option value={50}>50 / pág.</option>
                <option value={100}>100 / pág.</option>
              </select>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-700/80 text-slate-400 transition-colors hover:bg-slate-800 hover:text-textLight disabled:cursor-not-allowed disabled:opacity-40"
                title="Página anterior"
              >
                <ChevronLeft size={14} />
              </button>

              <div className="hidden items-center gap-0.5 sm:flex">
                {pageNumbers.map((n, index) => (
                  <React.Fragment key={n}>
                    {index > 0 && n - pageNumbers[index - 1] > 1 && (
                      <span className="px-1 text-slate-600">…</span>
                    )}
                    <button
                      onClick={() => setPage(n)}
                      className={`h-7 min-w-7 rounded-md px-1.5 text-[11px] font-semibold transition-colors ${
                        n === page
                          ? 'bg-primary text-white shadow-sm shadow-primary/25'
                          : 'text-textMuted hover:bg-slate-800 hover:text-textLight'
                      }`}
                    >
                      {n}
                    </button>
                  </React.Fragment>
                ))}
              </div>

              <span className="px-1 text-[11px] sm:hidden">{page} / {pagination.pages}</span>

              <button
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                disabled={page >= pagination.pages}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-700/80 text-slate-400 transition-colors hover:bg-slate-800 hover:text-textLight disabled:cursor-not-allowed disabled:opacity-40"
                title="Página siguiente"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Cargando detalle */}
      {detailLoading && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-white/20 border-t-white" />
        </div>
      )}

      {/* Modal Ticket */}
      {selectedSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm print:block print:bg-white print:p-0">
          <div className="flex max-h-[92vh] w-full max-w-sm flex-col overflow-hidden rounded-2xl bg-white text-black shadow-2xl print:max-h-none print:w-[80mm] print:border-none print:shadow-none">
            <div className="no-print flex shrink-0 items-center justify-between gap-2 border-b border-gray-200 bg-slate-50 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                  selectedSale.estado === 'anulada' ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'
                }`}>
                  <Receipt size={16} />
                </div>
                <div>
                  <p className="text-sm font-bold leading-tight">Ticket {selectedSale.numeroTicket}</p>
                  <p className="flex items-center gap-1 text-[10px] text-gray-500">
                    {selectedSale.estado === 'anulada' ? 'Venta anulada' : 'Venta completada'}
                    <span>·</span>
                    {selectedSale.items?.length || 0} ítems
                  </p>
                </div>
              </div>
              <button onClick={() => setSelectedSale(null)} className="rounded-md p-1 text-gray-400 transition-colors hover:bg-gray-200 hover:text-gray-700">
                <X size={18} />
              </button>
            </div>

            <div className="ticket-content flex-1 overflow-y-auto bg-white p-6 font-mono print:w-[80mm] print:overflow-visible print:p-0 print:text-[12px]">
              <div className="mb-4 text-center">
                {selectedSale.estado === 'anulada' && (
                  <div className="mb-3 inline-block -rotate-12 rounded-lg border-2 border-red-600 px-4 py-1 text-base font-bold text-red-600">
                    ANULADA
                  </div>
                )}
                <h2 className="text-xl font-bold uppercase tracking-wide">MASCOTIENDA</h2>
                <p className="text-xs">Comprobante de venta</p>
                <p className="mt-2 inline-block rounded bg-gray-200 px-2 py-1 text-xs font-bold print:block print:w-full print:border-y print:border-black print:bg-transparent">
                  TICKET NO: {selectedSale.numeroTicket}
                </p>
              </div>

              <div className="mb-3 flex justify-between border-b border-t border-dashed border-gray-300 py-2 text-xs">
                <span>{formatSaleDate(selectedSale.fecha)}</span>
                <span>{formatSaleTime(selectedSale.fecha)}</span>
              </div>

              <table className="mb-3 w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="w-8 pb-1">Cant</th>
                    <th className="pb-1">Desc</th>
                    <th className="pb-1 text-right">SubT</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedSale.items?.map((item, idx) => (
                    <tr key={idx} className="border-b border-gray-100 align-top last:border-0">
                      <td className="py-1 font-bold">
                        {item.esVentaSuelta ? `${formatStock(item.kilosVendidos)} kg` : `${item.cantidad}x`}
                      </td>
                      <td className="py-1 pr-1">{item.producto?.nombre || 'Producto eliminado'}</td>
                      <td className="whitespace-nowrap py-1 text-right">{formatCurrency(item.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="space-y-1 border-t border-dashed border-gray-300 pt-2 text-right text-sm">
                <p>Subtotal: {formatCurrency(selectedSale.subtotal)}</p>
                {selectedSale.descuento > 0 && (
                  <p>Desc {selectedSale.descuento}%: -{formatCurrency(selectedSale.subtotal * selectedSale.descuento / 100)}</p>
                )}
                <p className="mt-2 text-lg font-bold">TOTAL: {formatCurrency(selectedSale.totalFinal)}</p>
              </div>

              <div className="mt-4 space-y-1 border-t border-gray-100 pt-2 text-right text-xs">
                <p>Pago: <span className="font-bold uppercase">{selectedSale.metodoPago}</span></p>
                {selectedSale.metodoPago === 'efectivo' && <p>Recibido: {formatCurrency(selectedSale.montoPagado)}</p>}
                {selectedSale.metodoPago === 'efectivo' && <p>Vuelto: {formatCurrency(selectedSale.vuelto)}</p>}
              </div>

              {selectedSale.notas && (
                <div className="mt-3 border-t border-gray-100 pt-2 text-xs">
                  <p className="font-bold">Notas:</p>
                  <p className="mt-0.5 text-gray-600">{selectedSale.notas}</p>
                </div>
              )}

              <div className="mt-6 text-center text-xs">
                <p>Cajero: {getEmployeeName(selectedSale.empleado)}</p>
                <p className="mt-2 text-[10px] text-gray-500">Documento no válido como factura</p>
              </div>
            </div>

            <div className="no-print mt-auto flex shrink-0 flex-col gap-2 border-t border-gray-200 bg-slate-100 p-3">
              <div className="flex gap-2">
                <button
                  onClick={() => window.print()}
                  className="flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-slate-800 text-xs font-bold text-white transition-colors hover:bg-black"
                >
                  <Printer size={15} />
                  Imprimir
                </button>
                <button
                  onClick={() => setSelectedSale(null)}
                  className="flex h-10 flex-1 items-center justify-center rounded-xl border border-gray-300 bg-white text-xs font-bold text-gray-700 transition-colors hover:bg-gray-50"
                >
                  Cerrar
                </button>
              </div>
              {user?.rol === 'admin' && selectedSale.estado === 'completada' && (
                <button
                  onClick={() => handleAnular(selectedSale)}
                  className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 text-[11px] font-bold text-red-600 transition-colors hover:bg-red-100"
                >
                  <Ban size={14} />
                  Anular venta y reponer stock
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sales;
