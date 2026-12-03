import React, { useState, useEffect, useContext } from 'react';
import api from '../api/axios';
import { useDebounce } from '../hooks/useDebounce';
import { AuthContext } from '../context/AuthContext';
import { PlusCircle, Search, Edit2, Trash2, X, Image as ImageIcon, PackagePlus, Plus, Minus, Download, Check, Package, PackageX, Boxes } from 'lucide-react';
import toast from 'react-hot-toast';

const formatCurrency = (val) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(val);

const formatStock = (val) => {
  if (val === undefined || val === null) return '0';
  return Number.isInteger(val) ? val.toString() : Number(val).toFixed(2);
};

const Products = () => {
  const { user } = useContext(AuthContext);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [filterWithoutMovement, setFilterWithoutMovement] = useState(false);
  const [withoutMovementData, setWithoutMovementData] = useState(null);
  const [loadingWM, setLoadingWM] = useState(false);

  const withoutMovementIds = withoutMovementData
    ? new Set(withoutMovementData.products.map(p => p._id))
    : new Set();

  const displayProducts = filterWithoutMovement
    ? products.filter(p => withoutMovementIds.has(p._id))
    : products;

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    nombre: '', sku: '', categoria: '', precioCompra: 0, precioVenta: 0, 
    stock: 0, stockMinimo: 5, unidadMedida: 'unidad', proveedor: '', imagen: '',
    esGenerico: false, esBolsaAlimento: false, kilosPorBolsa: '', margenSuelto: 42
  });

  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [stockFormData, setStockFormData] = useState({ tipo: 'entrada', cantidad: '', motivo: '' });
  const [stockProduct, setStockProduct] = useState(null);

  // Selección masiva
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkAction, setBulkAction] = useState('');
  const [bulkValue, setBulkValue] = useState('');
  const [showBulkValueInput, setShowBulkValueInput] = useState(false);
  const [loadingBulk, setLoadingBulk] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [debouncedSearch, selectedCategory]);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data);
      if (res.data.length > 0) {
        setFormData(prev => ({ ...prev, categoria: res.data[0]._id }));
      }
    } catch (error) {
      console.error(error);
    }
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      let url = '/products?';
      if (debouncedSearch) url += `search=${debouncedSearch}&`;
      if (selectedCategory !== 'all') url += `category=${selectedCategory}`;
      
      const res = await api.get(url);
      setProducts(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const calculateMargin = (compra, venta) => {
    if (!compra || compra === 0) return 0;
    return (((venta - compra) / compra) * 100).toFixed(2);
  };

  const handleMarginChange = (e) => {
    const margin = parseFloat(e.target.value) || 0;
    const compra = parseFloat(formData.precioCompra) || 0;
    const newVenta = compra * (1 + (margin / 100));
    setFormData({ ...formData, precioVenta: parseFloat(newVenta.toFixed(2)) });
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
  };

  const openNewModal = () => {
    setEditingId(null);
    setFormData({
      nombre: '', sku: '', categoria: categories[0]?._id || '', 
      precioCompra: 0, precioVenta: 0, stock: 0, stockMinimo: 5, 
      unidadMedida: 'unidad', proveedor: '', imagen: '',
      esGenerico: false, esBolsaAlimento: false, kilosPorBolsa: '', margenSuelto: 42
    });
    setIsModalOpen(true);
  };

  const openEditModal = (p) => {
    setEditingId(p._id);
    setFormData({
      nombre: p.nombre, sku: p.sku, categoria: p.categoria._id, 
      precioCompra: p.precioCompra, precioVenta: p.precioVenta, 
      stock: p.stock, stockMinimo: p.stockMinimo, 
      unidadMedida: p.unidadMedida, proveedor: p.proveedor || '', imagen: p.imagen || '',
      esGenerico: p.esGenerico || false, esBolsaAlimento: p.esBolsaAlimento || false, 
      kilosPorBolsa: p.kilosPorBolsa || '', margenSuelto: p.margenSuelto || 42
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/products/${editingId}`, formData);
        toast.success('Producto actualizado');
      } else {
        await api.post('/products', formData);
        toast.success('Producto creado');
      }
      setIsModalOpen(false);
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al guardar producto');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de eliminar este producto?')) {
      try {
        await api.delete(`/products/${id}`);
        toast.success('Producto eliminado');
        fetchProducts();
      } catch {
        toast.error('Error al eliminar');
      }
    }
  };

  const openStockModal = (p) => {
    setStockProduct(p);
    setStockFormData({ tipo: 'entrada', cantidad: '', motivo: '' });
    setIsStockModalOpen(true);
  };

  const handleStockSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/products/${stockProduct._id}/stock`, stockFormData);
      toast.success('Stock ajustado exitosamente');
      setIsStockModalOpen(false);
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al ajustar stock');
    }
  };

  const quickAdjustStock = async (product, amount) => {
    if (product.stock + amount < 0) return toast.error('El stock no puede ser negativo');
    
    try {
      const tipo = amount > 0 ? 'entrada' : 'salida';
      await api.patch(`/products/${product._id}/stock`, {
        tipo,
        cantidad: Math.abs(amount),
        motivo: 'Ajuste rápido'
      });
      toast.success('Stock actualizado');
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al actualizar stock');
    }
  };

  const exportToCSV = () => {
     if (!products || products.length === 0) return toast.error('No hay productos para exportar');
     
     let csvContent = "data:text/csv;charset=utf-8,";
     csvContent += "Producto,SKU,Categoria,Stock,Unidad,Stock Minimo,Costo,Precio Venta,Margen (%)\n";
     
     products.forEach(p => {
        const nombre = `"${(p.nombre || '').replace(/"/g, '""')}"`;
        const sku = `"${(p.sku || '').replace(/"/g, '""')}"`;
        const categoria = `"${(p.categoria?.nombre || '').replace(/"/g, '""')}"`;
        const stock = p.stock || 0;
        const unidad = p.unidadMedida || '';
        const min = p.stockMinimo || 0;
        const costo = p.precioCompra || 0;
        const venta = p.precioVenta || 0;
        const margen = calculateMargin(costo, venta);

        csvContent += `${nombre},${sku},${categoria},${stock},${unidad},${min},${costo},${venta},${margen}\n`;
     });

     const encodedUri = encodeURI(csvContent);
     const link = document.createElement("a");
     link.setAttribute("href", encodedUri);
     link.setAttribute("download", `inventario_completo.csv`);
     document.body.appendChild(link);
     link.click();
     document.body.removeChild(link);
  };

  // ── Selección masiva ──────────────────────────────────────────
  const toggleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === displayProducts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(displayProducts.map(p => p._id));
    }
  };

  const BULK_ACTIONS = [
    { value: 'eliminar',           label: '🗑️  Eliminar seleccionados',         needsValue: false },
    { value: 'limpiar_stock',      label: '📦  Limpiar stock (poner en 0)',     needsValue: false },
    { value: 'agregar_stock',      label: '➕  Agregar unidades de stock',    needsValue: true, placeholder: 'Cantidad a agregar', type: 'number' },
    { value: 'aplicar_margen_venta', label: '📈  Subir precio venta en %',     needsValue: true, placeholder: 'Ej: 5 (para +5%)', type: 'number' },
    { value: 'aplicar_margen_costo', label: '🔄  Recalcular precio desde costo en %', needsValue: true, placeholder: 'Ej: 42 (costo + 42%)', type: 'number' },
  ];

  const handleBulkActionChange = (e) => {
    const a = e.target.value;
    setBulkAction(a);
    setBulkValue('');
    const found = BULK_ACTIONS.find(x => x.value === a);
    setShowBulkValueInput(found?.needsValue || false);
  };

  const handleBulkExecute = async () => {
    if (!bulkAction) return toast.error('Seleccioná una acción');
    if (selectedIds.length === 0) return toast.error('No hay productos seleccionados');

    const accionInfo = BULK_ACTIONS.find(x => x.value === bulkAction);
    if (accionInfo?.needsValue && !bulkValue) return toast.error('Ingresá un valor para esta acción');

    const confirmMsg = `¿Ejecutar "${accionInfo?.label}" sobre ${selectedIds.length} productos?`;
    if (!window.confirm(confirmMsg)) return;

    setLoadingBulk(true);
    try {
      const res = await api.post('/products/bulk-action', {
        ids: selectedIds,
        accion: bulkAction,
        valor: bulkValue
      });
      toast.success(res.data.message);
      setSelectedIds([]);
      setBulkAction('');
      setBulkValue('');
      setShowBulkValueInput(false);
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al ejecutar acción masiva');
    } finally {
      setLoadingBulk(false);
    }
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex shrink-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/20">
            <Package size={21} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-2xl font-bold tracking-tight text-textLight sm:text-3xl">Productos</h1>
              {!loading && (
                <span className="rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-bold text-indigo-300">
                  {displayProducts.length}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-textMuted sm:text-sm">Inventario, precios y stock en un solo lugar</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={exportToCSV}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-800/60 px-3.5 text-xs font-semibold text-textMuted transition-colors hover:border-slate-600 hover:text-textLight sm:flex-none"
            title="Exportar inventario a Excel/CSV"
          >
            <Download size={15} className="text-emerald-400" />
            Exportar
          </button>
          {(user?.rol === 'admin') && (
            <button
              onClick={openNewModal}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-4 text-xs font-bold text-white shadow-lg shadow-indigo-500/25 transition-all hover:from-indigo-600 hover:to-violet-700 hover:shadow-indigo-500/40 sm:flex-none"
            >
              <PlusCircle size={16} />
              Nuevo producto
            </button>
          )}
        </div>
      </div>

      <div className="shrink-0 rounded-2xl border border-slate-800/80 bg-surface p-3 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={17} />
            <input
              type="text"
              placeholder="Buscar por nombre o SKU..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-700/80 bg-background pl-9 pr-9 text-sm text-textLight placeholder:text-slate-600 transition-colors focus:border-indigo-500/60 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-800 hover:text-textLight"
                title="Limpiar búsqueda"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={async () => {
                if (filterWithoutMovement) { setFilterWithoutMovement(false); return; }
                if (!withoutMovementData) {
                  setLoadingWM(true);
                  try {
                    const { data } = await api.get('/products/without-movement?months=3');
                    setWithoutMovementData(data);
                  } catch {
                    toast.error('Error al cargar');
                    return;
                  } finally {
                    setLoadingWM(false);
                  }
                }
                setFilterWithoutMovement(true);
              }}
              className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors sm:flex-none ${
                filterWithoutMovement
                  ? 'border-red-500/40 bg-red-500/15 text-red-300'
                  : 'border-slate-700/80 bg-slate-800/50 text-textMuted hover:border-slate-600 hover:text-textLight'
              }`}
              title="Productos sin ventas en los últimos 3 meses"
            >
              {loadingWM ? (
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : (
                <PackageX size={14} />
              )}
              {filterWithoutMovement ? 'Viendo sin ventas' : 'Sin ventas'}
            </button>
            <span className="hidden shrink-0 items-center gap-1.5 rounded-lg border border-slate-800 bg-background/60 px-2.5 py-2 text-[10px] font-semibold text-textMuted sm:flex">
              <Boxes size={12} className="text-indigo-400" />
              {loading ? '...' : `${displayProducts.length} productos`}
            </span>
          </div>
        </div>

        {/* Filtros de Categoría */}
        <div className="custom-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-0.5">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              selectedCategory === 'all'
                ? 'bg-primary text-white shadow-md shadow-primary/20'
                : 'bg-slate-800/70 text-textMuted hover:bg-slate-700/70 hover:text-textLight'
            }`}
          >
            Todas
          </button>
          {categories.map(cat => (
            <button
              key={cat._id}
              onClick={() => setSelectedCategory(cat._id)}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selectedCategory === cat._id
                  ? ''
                  : 'border-slate-700/60 bg-slate-900/40 text-textMuted hover:border-slate-600 hover:text-textLight'
              }`}
              style={selectedCategory === cat._id ? {
                backgroundColor: `${cat.color}1f`,
                color: cat.color,
                borderColor: `${cat.color}66`
              } : undefined}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: selectedCategory === cat._id ? cat.color : '#64748b' }}
              />
              {cat.nombre}
            </button>
          ))}
        </div>

        {filterWithoutMovement && (
          <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/[0.06] px-2.5 py-1.5 text-[11px] text-red-300">
            <PackageX size={12} className="shrink-0" />
            <span>Mostrando solo productos sin movimiento ({withoutMovementData?.total || displayProducts.length})</span>
            <button
              onClick={() => setFilterWithoutMovement(false)}
              className="ml-auto rounded-md p-0.5 text-red-300/70 transition-colors hover:bg-red-500/10 hover:text-red-200"
              title="Quitar filtro"
            >
              <X size={13} />
            </button>
          </div>
        )}

        {/* Acciones masivas */}
        {selectedIds.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-indigo-500/25 bg-indigo-500/[0.07] p-2.5">
            <span className="flex items-center gap-1.5 rounded-lg bg-indigo-500/15 px-2 py-1 text-[11px] font-bold text-indigo-300">
              <Check size={12} />
              {selectedIds.length} seleccionado{selectedIds.length === 1 ? '' : 's'}
            </span>
            <select
              value={bulkAction}
              onChange={handleBulkActionChange}
              className="h-9 rounded-lg border border-slate-700 bg-surface px-2.5 text-xs text-textLight focus:border-indigo-500/60 focus:outline-none"
            >
              <option value="">— Acción masiva —</option>
              {BULK_ACTIONS.map(a => (
                <option key={a.value} value={a.value}>{a.label}</option>
              ))}
            </select>
            {showBulkValueInput && (
              <input
                type="number"
                value={bulkValue}
                onChange={(e) => setBulkValue(e.target.value)}
                placeholder={BULK_ACTIONS.find(x => x.value === bulkAction)?.placeholder || 'Valor'}
                className="h-9 w-32 rounded-lg border border-slate-700 bg-background px-2.5 text-xs text-textLight placeholder:text-slate-600 focus:border-indigo-500/60 focus:outline-none"
              />
            )}
            <button
              onClick={handleBulkExecute}
              disabled={!bulkAction || loadingBulk}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-500 px-3.5 text-xs font-bold text-white transition-colors hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loadingBulk ? (
                <>
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Aplicando...
                </>
              ) : 'Aplicar'}
            </button>
            <button
              onClick={() => { setSelectedIds([]); setBulkAction(''); setBulkValue(''); setShowBulkValueInput(false); }}
              className="ml-auto flex h-8 w-8 items-center justify-center rounded-lg text-indigo-300/70 transition-colors hover:bg-indigo-500/10 hover:text-indigo-200"
              title="Limpiar selección"
            >
              <X size={15} />
            </button>
          </div>
        )}
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-800/80 bg-surface">
        <div className="custom-scrollbar flex-1 overflow-auto">
          <table className="w-full min-w-[540px] table-fixed border-collapse text-left text-sm text-textLight md:min-w-0">
            <thead className="sticky top-0 z-10 bg-slate-900/95 text-[10px] uppercase tracking-[0.14em] text-slate-500 backdrop-blur">
              <tr className="border-b border-slate-800">
                <th className="w-10 px-3 py-3.5 sm:pl-4">
                  <button
                    onClick={toggleSelectAll}
                    className="text-textMuted transition-colors hover:text-primary"
                    title={selectedIds.length === displayProducts.length ? 'Deseleccionar todo' : 'Seleccionar todo'}
                  >
                    {selectedIds.length === displayProducts.length && displayProducts.length > 0 ? (
                      <span className="flex h-[18px] w-[18px] items-center justify-center rounded-md bg-indigo-500 text-white shadow-sm shadow-indigo-500/30">
                        <Check size={12} strokeWidth={3} />
                      </span>
                    ) : (
                      <span className="flex h-[18px] w-[18px] rounded-md border border-slate-600 transition-colors hover:border-slate-400" />
                    )}
                  </button>
                </th>
                <th className="px-3 py-3.5">Producto</th>
                <th className="hidden w-[132px] px-3 py-3.5 xl:table-cell">Categoría</th>
                <th className="w-[168px] px-3 py-3.5">Stock</th>
                <th className="hidden w-[104px] px-3 py-3.5 text-right 2xl:table-cell">Compra</th>
                <th className="w-[108px] px-3 py-3.5 text-right">Venta</th>
                <th className="hidden w-[84px] px-3 py-3.5 text-right lg:table-cell">Margen</th>
                <th className="w-[112px] px-3 py-3.5 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {loading ? (
                <tr>
                  <td colSpan="8" className="p-0">
                    <div className="divide-y divide-slate-800/70">
                      {Array.from({ length: 8 }).map((_, i) => (
                        <div key={i} className="flex items-center gap-3 px-4 py-3">
                          <div className="h-[18px] w-[18px] shrink-0 animate-pulse rounded-md bg-slate-800" />
                          <div className="h-9 w-9 shrink-0 animate-pulse rounded-lg bg-slate-800" />
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="h-3 w-1/3 animate-pulse rounded bg-slate-800" />
                            <div className="h-2 w-1/6 animate-pulse rounded bg-slate-800/70" />
                          </div>
                          <div className="h-5 w-24 animate-pulse rounded-md bg-slate-800" />
                          <div className="h-4 w-16 animate-pulse rounded bg-slate-800" />
                        </div>
                      ))}
                    </div>
                  </td>
                </tr>
              ) : displayProducts.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-4 py-16">
                    <div className="flex flex-col items-center text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/60 text-slate-600">
                        {filterWithoutMovement ? <PackageX size={24} /> : <Boxes size={24} />}
                      </div>
                      <p className="mt-3 text-sm font-semibold text-textLight">
                        {filterWithoutMovement ? 'Sin productos estancados' : 'No se encontraron productos'}
                      </p>
                      <p className="mt-1 max-w-xs text-xs leading-relaxed text-textMuted">
                        {filterWithoutMovement
                          ? 'Todos los productos de esta categoría tuvieron ventas en los últimos 3 meses.'
                          : 'Probá con otro nombre, SKU o categoría, o creá un producto nuevo.'}
                      </p>
                      {!filterWithoutMovement && user?.rol === 'admin' && (
                        <button
                          onClick={openNewModal}
                          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-indigo-600"
                        >
                          <PlusCircle size={14} />
                          Nuevo producto
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                displayProducts.map((p) => {
                  const isSelected = selectedIds.includes(p._id);
                  const margin = Number(calculateMargin(p.precioCompra, p.precioVenta));
                  const stockTone = p.stock <= 0
                    ? 'border-red-500/25 bg-red-500/10 text-red-400'
                    : p.stock <= p.stockMinimo
                      ? 'border-amber-500/25 bg-amber-500/10 text-amber-400'
                      : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400';
                  const stockDot = p.stock <= 0 ? 'bg-red-400' : p.stock <= p.stockMinimo ? 'bg-amber-400' : 'bg-emerald-400';
                  const marginTone = margin > 30
                    ? 'bg-emerald-500/10 text-emerald-400'
                    : margin > 0
                      ? 'bg-amber-500/10 text-amber-400'
                      : 'bg-red-500/10 text-red-400';
                  const unit = p.unidadMedida === 'unidad' ? 'u.' : p.unidadMedida;

                  return (
                    <tr
                      key={p._id}
                      className={`group transition-colors ${isSelected ? 'bg-indigo-500/[0.06]' : 'hover:bg-slate-800/40'}`}
                    >
                      <td className="relative px-3 py-2.5 sm:pl-4">
                        {isSelected && (
                          <span className="absolute left-0 top-1/2 h-6 w-0.5 -translate-y-1/2 rounded-r-full bg-indigo-500" />
                        )}
                        <button
                          onClick={() => toggleSelect(p._id)}
                          className="text-textMuted transition-colors hover:text-primary"
                          title={isSelected ? 'Deseleccionar' : 'Seleccionar'}
                        >
                          {isSelected ? (
                            <span className="flex h-[18px] w-[18px] items-center justify-center rounded-md bg-indigo-500 text-white shadow-sm shadow-indigo-500/30">
                              <Check size={12} strokeWidth={3} />
                            </span>
                          ) : (
                            <span className="flex h-[18px] w-[18px] rounded-md border border-slate-600 transition-colors group-hover:border-slate-400" />
                          )}
                        </button>
                      </td>

                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-3">
                          {p.imagen ? (
                            <img src={p.imagen} alt={p.nombre} className="h-9 w-9 shrink-0 rounded-lg border border-slate-700/60 object-cover" />
                          ) : (
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/60 bg-slate-900/60 text-slate-500">
                              <ImageIcon size={15} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="break-words text-[13px] font-semibold leading-snug text-textLight">{p.nombre}</p>
                            <p className="mt-1 flex items-center gap-1.5 truncate font-mono text-[10px] uppercase tracking-wide text-slate-500">
                              {p.sku}
                              {p.esBolsaAlimento && (
                                <span className="rounded bg-indigo-500/10 px-1 py-px font-sans text-[9px] font-bold normal-case text-indigo-300">bolsa</span>
                              )}
                              {p.esGenerico && (
                                <span className="rounded bg-slate-700/60 px-1 py-px font-sans text-[9px] font-bold normal-case text-slate-400">manual</span>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="hidden px-3 py-2.5 xl:table-cell">
                        {p.categoria ? (
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-semibold"
                            style={{
                              backgroundColor: `${p.categoria.color || '#64748b'}1f`,
                              color: p.categoria.color || '#94a3b8',
                              borderColor: `${p.categoria.color || '#64748b'}55`
                            }}
                          >
                            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: p.categoria.color || '#64748b' }} />
                            {p.categoria.nombre}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-600">—</span>
                        )}
                      </td>

                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => quickAdjustStock(p, -1)}
                            disabled={p.stock <= 0}
                            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-700 bg-slate-800/60 text-slate-400 transition-colors hover:border-slate-600 hover:bg-slate-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                            title="Restar 1"
                          >
                            <Minus size={12} />
                          </button>
                          <span
                            className={`inline-flex min-w-[74px] items-center justify-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-bold leading-none ${stockTone}`}
                            title={`Stock mínimo: ${formatStock(p.stockMinimo)} ${unit}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${stockDot}`} />
                            {formatStock(p.stock)} {unit}
                          </span>
                          <button
                            onClick={() => quickAdjustStock(p, 1)}
                            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-700 bg-slate-800/60 text-slate-400 transition-colors hover:border-slate-600 hover:bg-slate-700 hover:text-white"
                            title="Sumar 1"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      </td>

                      <td className="hidden px-3 py-2.5 text-right text-xs text-textMuted 2xl:table-cell">{formatCurrency(p.precioCompra)}</td>

                      <td className="px-3 py-2.5 text-right text-[13px] font-bold text-primary">{formatCurrency(p.precioVenta)}</td>

                      <td className="hidden px-3 py-2.5 text-right lg:table-cell">
                        <span className={`inline-flex rounded-md px-1.5 py-0.5 text-[11px] font-bold ${marginTone}`}>
                          {margin}%
                        </span>
                      </td>

                      <td className="px-3 py-2.5">
                        <div className="flex items-center justify-center gap-0.5">
                          <button
                            onClick={() => openStockModal(p)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-emerald-500/10 hover:text-emerald-400"
                            title="Ajustar stock"
                          >
                            <PackagePlus size={15} />
                          </button>
                          <button
                            onClick={() => openEditModal(p)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-blue-500/10 hover:text-blue-400"
                            title="Editar"
                          >
                            <Edit2 size={14} />
                          </button>
                          {(user?.rol === 'admin') && (
                            <button
                              onClick={() => handleDelete(p._id)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-500/10 hover:text-red-400"
                              title="Eliminar"
                            >
                              <Trash2 size={14} />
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

        {!loading && displayProducts.length > 0 && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 px-4 py-2.5 text-[11px] text-textMuted">
            <span>{displayProducts.length} producto{displayProducts.length === 1 ? '' : 's'} en la vista</span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                {displayProducts.filter(p => p.stock > 0 && p.stock <= p.stockMinimo).length} con stock bajo
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
                {displayProducts.filter(p => p.stock <= 0).length} sin stock
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-surface w-full max-w-2xl rounded-2xl border border-slate-700 shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center p-6 border-b border-slate-800">
              <h3 className="text-xl font-bold text-textLight">{editingId ? 'Editar Producto' : 'Nuevo Producto'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-textMuted hover:text-textLight"><X size={24} /></button>
            </div>
            
            <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
               <form id="productForm" onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-textMuted mb-2">Nombre del Producto</label>
                    <input required name="nombre" value={formData.nombre} onChange={handleInputChange} type="text" className="w-full bg-background border border-slate-700 rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
                 </div>
                 
                 <div>
                    <label className="block text-sm font-medium text-textMuted mb-2">SKU / Código</label>
                    <input required name="sku" value={formData.sku} onChange={handleInputChange} type="text" className="w-full bg-background border border-slate-700 rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
                 </div>

                 <div>
                    <label className="block text-sm font-medium text-textMuted mb-2">Categoría</label>
                    <select required name="categoria" value={formData.categoria} onChange={handleInputChange} className="w-full bg-background border border-slate-700 rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none">
                       {categories.map(c => <option key={c._id} value={c._id}>{c.nombre}</option>)}
                    </select>
                 </div>

                 <div className="md:col-span-2 border border-slate-700 p-4 rounded-xl space-y-4">
                    <h4 className="text-sm font-bold text-textLight">Configuración de Tienda de Mascotas</h4>
                    <div className="flex flex-col gap-3">
                       <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" name="esGenerico" checked={formData.esGenerico} onChange={handleInputChange} className="w-4 h-4 text-primary bg-slate-800 border-slate-600 rounded focus:ring-primary" />
                          <span className="text-sm text-textMuted">Es un producto genérico (Preguntar precio en el momento de la venta)</span>
                       </label>

                       <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" name="esBolsaAlimento" checked={formData.esBolsaAlimento} onChange={handleInputChange} className="w-4 h-4 text-primary bg-slate-800 border-slate-600 rounded focus:ring-primary" />
                          <span className="text-sm text-textMuted">Es bolsa de alimento fraccionable (Se puede vender suelto)</span>
                       </label>
                    </div>

                    {formData.esBolsaAlimento && (
                       <div className="grid grid-cols-2 gap-4 mt-4 bg-slate-800/30 p-3 rounded-lg border border-slate-800">
                          <div>
                             <label className="block text-xs font-medium text-textMuted mb-1">Kilos totales de la bolsa</label>
                             <input required type="number" step="0.1" min="0.1" name="kilosPorBolsa" value={formData.kilosPorBolsa} onChange={handleInputChange} className="w-full bg-background border border-slate-700 rounded-lg px-3 py-1.5 text-textLight focus:ring-1 focus:ring-primary focus:outline-none text-sm" />
                          </div>
                          <div>
                             <label className="block text-xs font-medium text-textMuted mb-1">Margen Venta Suelta (+%)</label>
                             <input required type="number" step="1" name="margenSuelto" value={formData.margenSuelto} onChange={handleInputChange} className="w-full bg-background border border-slate-700 rounded-lg px-3 py-1.5 text-textLight focus:ring-1 focus:ring-primary focus:outline-none text-sm" />
                          </div>
                       </div>
                    )}
                 </div>

                 <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-800/30 p-4 rounded-xl border border-slate-800">
                     <div>
                        <label className="block text-sm font-medium text-textMuted mb-2">Costo (Precio Compra)</label>
                        <input required min="0" step="0.01" name="precioCompra" value={formData.precioCompra} onChange={handleInputChange} type="number" className="w-full bg-background border border-slate-700 rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
                     </div>

                     <div>
                        <label className="block text-sm font-medium text-emerald-400 mb-2">Margen Ganancia (%)</label>
                        <div className="relative">
                           <input 
                              type="number" 
                              step="0.1" 
                              value={calculateMargin(formData.precioCompra, formData.precioVenta)} 
                              onChange={handleMarginChange} 
                              className="w-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold rounded-lg px-4 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none" 
                           />
                           <span className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500/50 font-bold">%</span>
                        </div>
                     </div>

                     <div>
                        <label className="block text-sm font-medium text-textMuted mb-2">Precio Venta Final</label>
                        <input required min="0" step="0.01" name="precioVenta" value={formData.precioVenta} onChange={handleInputChange} type="number" className="w-full bg-background border border-slate-700 rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
                     </div>
                 </div>

                  <div>
                    <label className="block text-sm font-medium text-textMuted mb-2">
                       {editingId ? 'Stock Actual' : 'Stock Inicial'}
                    </label>
                    <input required min="0" name="stock" value={formData.stock} onChange={handleInputChange} type="number" className="w-full bg-background border border-slate-700 rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
                  </div>

                 <div>
                    <label className="block text-sm font-medium text-textMuted mb-2">Stock Mínimo</label>
                    <input required min="0" name="stockMinimo" value={formData.stockMinimo} onChange={handleInputChange} type="number" className="w-full bg-background border border-slate-700 rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
                 </div>

                 {/* Espacio reservado para centrar */}
               </form>
            </div>

            <div className="p-6 border-t border-slate-800 flex justify-end gap-3 rounded-b-2xl shrink-0">
               <button onClick={() => setIsModalOpen(false)} className="px-6 py-2 rounded-lg border border-slate-700 text-textLight hover:bg-slate-800 transition-colors">Cancelar</button>
               <button type="submit" form="productForm" className="px-6 py-2 rounded-lg bg-primary hover:bg-primaryDark text-white font-semibold transition-colors shadow-lg shadow-primary/20">Guardar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Ajuste Stock */}
      {isStockModalOpen && stockProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-surface w-full max-w-sm rounded-2xl border border-slate-700 shadow-2xl flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-slate-800">
              <div>
                 <h3 className="text-xl font-bold text-textLight">Ajustar Stock</h3>
                 <p className="text-xs text-textMuted">{stockProduct.nombre}</p>
              </div>
              <button onClick={() => setIsStockModalOpen(false)} className="text-textMuted hover:text-textLight"><X size={24} /></button>
            </div>
            
            <form onSubmit={handleStockSubmit} className="p-6 space-y-4">
               <div>
                  <label className="block text-sm font-medium text-textMuted mb-2">Tipo de Movimiento</label>
                  <select required value={stockFormData.tipo} onChange={(e) => setStockFormData({...stockFormData, tipo: e.target.value})} className="w-full bg-background border border-slate-700 rounded-lg px-4 py-3 text-textLight focus:ring-1 focus:ring-primary focus:outline-none">
                     <option value="entrada">Entrada (+)</option>
                     <option value="salida">Salida (-)</option>
                     <option value="ajuste">Ajuste (Reemplazo directo)</option>
                  </select>
               </div>
               
               <div>
                  <label className="block text-sm font-medium text-textMuted mb-2">{stockFormData.tipo === 'ajuste' ? 'Nuevo Stock Total' : 'Cantidad a mover'}</label>
                  <input required min="1" value={stockFormData.cantidad} onChange={(e) => setStockFormData({...stockFormData, cantidad: e.target.value})} type="number" className="w-full bg-background border border-slate-700 rounded-lg px-4 py-3 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
               </div>

               <div>
                  <label className="block text-sm font-medium text-textMuted mb-2">Motivo (Opcional)</label>
                  <input value={stockFormData.motivo} onChange={(e) => setStockFormData({...stockFormData, motivo: e.target.value})} type="text" placeholder="Ej: Mercadería recibida, Vencimiento..." className="w-full bg-background border border-slate-700 rounded-lg px-4 py-3 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
               </div>

               <div className="pt-4 flex gap-3">
                  <button type="button" onClick={() => setIsStockModalOpen(false)} className="flex-1 py-3 rounded-lg border border-slate-700 text-textLight hover:bg-slate-800 transition-colors">Cancelar</button>
                  <button type="submit" className="flex-1 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-semibold transition-colors shadow-lg shadow-emerald-500/20">Confirmar</button>
               </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Products;
