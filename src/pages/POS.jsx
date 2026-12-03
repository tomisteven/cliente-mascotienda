import React, { useState, useEffect, useContext, useRef } from 'react';
import api from '../api/axios';
import { useDebounce } from '../hooks/useDebounce';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import {
   Search, Plus, Minus, Trash2, Printer, CheckCircle, Tag, ShoppingCart,
   XCircle, FileText, Package, ShoppingBag, X, Wallet, CreditCard, Landmark,
   StickyNote, ChevronUp
} from 'lucide-react';
import toast from 'react-hot-toast';

const formatCurrency = (val) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(Number(val) || 0);

const formatStock = (val) =>
   new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(Number(val) || 0);

const getStockUnit = (product) => {
   if (product.esBolsaAlimento) return 'bolsas';
   if (!product.unidadMedida || product.unidadMedida === 'unidad') return 'u.';
   return product.unidadMedida;
};

const PAYMENT_METHODS = [
   { id: 'efectivo', label: 'Efectivo', icon: Wallet },
   { id: 'tarjeta', label: 'Tarjeta', icon: CreditCard },
   { id: 'transferencia', label: 'Transfer.', icon: Landmark }
];

const POS = () => {
   const { user } = useContext(AuthContext);
   const {
      cartItems, addToCart, updateQuantity, removeFromCart, clearCart,
      discount, setDiscount, cartSubtotal, cartTotal
   } = useContext(CartContext);

   const [products, setProducts] = useState([]);
   const [categories, setCategories] = useState([]);
   const [loading, setLoading] = useState(true);

   // Filters
   const [searchTerm, setSearchTerm] = useState('');
   const debouncedSearch = useDebounce(searchTerm, 300);
   const [activeCategory, setActiveCategory] = useState('');

   // Payment
   const [metodoPago, setMetodoPago] = useState('efectivo');
   const [montoRecibido, setMontoRecibido] = useState('');
   const [notas, setNotas] = useState('');
   const [budgetName, setBudgetName] = useState('');
   const [budgetPhone, setBudgetPhone] = useState('');
   const [budgetNotas, setBudgetNotas] = useState('');
   const [showBudgetModal, setShowBudgetModal] = useState(false);

   // Checkout Modal
   const [showModal, setShowModal] = useState(false);
   const [ticketData, setTicketData] = useState(null);

   // Modals Interactivo Productos
   const [activeCustomProduct, setActiveCustomProduct] = useState(null); // { product, type: 'generic' | 'food' }
   const [customPriceInput, setCustomPriceInput] = useState('');

   const [foodSaleType, setFoodSaleType] = useState('kilos'); // 'kilos', 'money'
   const [foodInputValue, setFoodInputValue] = useState('');
   const [modalMargin, setModalMargin] = useState(42);

   // UI
   const [cartOpen, setCartOpen] = useState(false);
   const [notesOpen, setNotesOpen] = useState(false);

   const printRef = useRef(null);

   useEffect(() => {
      fetchCategories();
   }, []);

   useEffect(() => {
      fetchProducts();
   }, [debouncedSearch, activeCategory]);

   const fetchCategories = async () => {
      try {
         const res = await api.get('/categories');
         setCategories(res.data);
      } catch (error) {
         console.error(error);
      }
   };

   const fetchProducts = async () => {
      setLoading(true);
      try {
         let url = '/products?';
         if (debouncedSearch) url += `search=${debouncedSearch}&`;
         if (activeCategory) url += `category=${activeCategory}`;

         const res = await api.get(url);
         setProducts(res.data);
      } catch (error) {
         console.error(error);
      } finally {
         setLoading(false);
      }
   };

   const handleMontoChange = (e) => {
      setMontoRecibido(e.target.value);
   };

   const vueltoCalculado = montoRecibido ? (parseFloat(montoRecibido) - cartTotal) : 0;

   const getReservedUnits = (productId) =>
      cartItems
         .filter((i) => i.producto === productId)
         .reduce((acc, i) => acc + (Number(i.stockDeducido) || 0), 0);

   const handleAddProduct = (product) => {
      const available = Math.max(0, (Number(product.stock) || 0) - getReservedUnits(product._id));
      if (available <= 0) return toast.error('Sin stock disponible');

      if (product.esGenerico) {
         setActiveCustomProduct({ product, type: 'generic' });
         setCustomPriceInput('');
         return;
      }
      if (product.esBolsaAlimento) {
         setActiveCustomProduct({ product, type: 'food' });
         setFoodSaleType('kilos');
         setFoodInputValue('');
         setModalMargin(product.margenSuelto || 42);
         return;
      }

      const added = addToCart(product);
      if (!added) toast.error('No hay más stock disponible');
   };

   const handleCheckout = async () => {
      if (cartItems.length === 0) return toast.error('El carrito está vacío');
      if (metodoPago === 'efectivo' && montoRecibido && parseFloat(montoRecibido) < cartTotal) {
         return toast.error('El monto recibido es menor al total');
      }

      try {
         const payload = {
            items: cartItems.map(i => ({
               producto: i.producto,
               cantidad: i.cantidad,
               precioUnitario: i.precioUnitario,
               esVentaSuelta: i.esVentaSuelta,
               kilosVendidos: i.kilosVendidos,
               subtotal: i.subtotal
            })),
            descuento: discount,
            metodoPago,
            notas: notas.trim() || undefined,
            montoPagado: metodoPago === 'efectivo' && montoRecibido ? parseFloat(montoRecibido) : cartTotal
         };

         const res = await api.post('/sales', payload);
         setTicketData(res.data);
         setShowModal(true);
         setCartOpen(false);
         toast.success('Venta registrada con éxito');
      } catch (error) {
         toast.error(error.response?.data?.message || 'Error al procesar la venta');
      }
   };

   const handleBudget = async () => {
      if (cartItems.length === 0) return toast.error('El carrito está vacío');

      try {
         const payload = {
            items: cartItems.map(i => ({
               producto: i.producto,
               cantidad: i.cantidad,
               precioUnitario: i.precioVenta,
               subtotal: i.subtotal
            })),
            descuento: discount,
            notas: budgetNotas.trim() || undefined,
            clienteNombre: budgetName.trim() || undefined,
            clienteTelefono: budgetPhone.trim() || undefined
         };

         await api.post('/budgets', payload);
         toast.success('Presupuesto creado');
         clearCart();
         setBudgetName('');
         setBudgetPhone('');
         setBudgetNotas('');
         setCartOpen(false);
      } catch (error) {
         toast.error(error.response?.data?.message || 'Error al crear presupuesto');
      }
   };

   const printTicket = () => {
      window.print();
   };

   const handleNextSale = () => {
      setShowModal(false);
      setTicketData(null);
      clearCart();
      setMetodoPago('efectivo');
      setMontoRecibido('');
      setNotas('');
      setNotesOpen(false);
      setCartOpen(false);
      fetchProducts(); // refresh stock
   };

   const handleCancelLastSale = async () => {
      if (!ticketData) return;
      if (window.confirm('¿Anular esta venta recién hecha y devolver los productos al stock?')) {
         try {
            await api.patch(`/sales/${ticketData._id}/anular`);
            toast.success('Venta anulada con éxito. Stock devuelto.');
            setShowModal(false);
            setTicketData(null);
            fetchProducts(); // refresh stock para ver los productos devueltos
         } catch (error) {
            toast.error(error.response?.data?.message || 'Error al anular venta');
         }
      }
   };

   return (
      <div className="flex flex-col gap-4 md:h-full md:flex-row md:gap-5">
         {/* Columna Izquierda - Catálogo */}
         <div className="flex min-w-0 flex-1 flex-col gap-3 md:h-full md:min-h-0">
            {/* Buscador y Filtros */}
            <div className="shrink-0 rounded-2xl border border-slate-800/80 bg-surface p-3 sm:p-4">
               <div className="flex items-center gap-2">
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
                           type="button"
                           onClick={() => setSearchTerm('')}
                           className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-800 hover:text-textLight"
                           title="Limpiar búsqueda"
                        >
                           <X size={13} />
                        </button>
                     )}
                  </div>
                  <span className="hidden shrink-0 items-center gap-1.5 rounded-lg border border-slate-800 bg-background/60 px-2.5 py-1.5 text-[10px] font-semibold text-textMuted sm:flex">
                     <Package size={12} className="text-indigo-400" />
                     {loading ? '...' : `${products.length} posibles`}
                  </span>
               </div>

               <div className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5 custom-scrollbar">
                  <button
                     onClick={() => setActiveCategory('')}
                     className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        activeCategory === '' ? 'bg-primary text-white shadow-md shadow-primary/20' : 'bg-slate-800/70 text-textMuted hover:bg-slate-700/70'
                     }`}
                  >
                     Todas
                  </button>
                  {categories.map((c) => (
                     <button
                        key={c._id}
                        onClick={() => setActiveCategory(c._id)}
                        className="flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors"
                        style={{
                           backgroundColor: activeCategory === c._id ? `${c.color}1f` : 'rgba(30,41,59,0.7)',
                           color: activeCategory === c._id ? c.color : '#94a3b8',
                           borderColor: activeCategory === c._id ? `${c.color}66` : 'transparent'
                        }}
                     >
                        <Tag size={11} fill={activeCategory === c._id ? c.color : 'none'} />
                        {c.nombre}
                     </button>
                  ))}
               </div>
            </div>

            {/* Grid de Productos */}
            <div className="custom-scrollbar grid content-start grid-cols-2 gap-3 pb-28 sm:grid-cols-3 md:grid-cols-2 md:min-h-0 md:flex-1 md:overflow-y-auto md:pb-2 md:pr-1 lg:grid-cols-3 xl:grid-cols-4">
               {loading ? (
                  <div className="col-span-full flex justify-center py-10">
                     <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-indigo-500 border-t-transparent" />
                  </div>
               ) : products.length === 0 ? (
                  <div className="col-span-full flex flex-col items-center justify-center py-12 text-center">
                     <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/60 text-slate-600">
                        <Search size={20} />
                     </div>
                     <p className="mt-3 text-sm font-semibold text-textLight">Sin resultados</p>
                     <p className="mt-1 text-xs text-textMuted">Probá con otro nombre, SKU o categoría.</p>
                  </div>
               ) : (
                  products.map((p) => {
                     const reservedUnits = getReservedUnits(p._id);
                     const available = Math.max(0, (Number(p.stock) || 0) - reservedUnits);
                     const stockUnit = getStockUnit(p);
                     const stockTone = available <= 0
                        ? 'border-red-500/20 bg-red-500/10 text-red-400'
                        : available <= (Number(p.stockMinimo) || 0)
                           ? 'border-amber-500/20 bg-amber-500/10 text-amber-400'
                           : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400';
                     const stockDot = available <= 0
                        ? 'bg-red-400'
                        : available <= (Number(p.stockMinimo) || 0)
                           ? 'bg-amber-400'
                           : 'bg-emerald-400';
                     const ProductIcon = p.esBolsaAlimento ? ShoppingBag : p.esGenerico ? Tag : Package;

                     return (
                        <div
                           key={p._id}
                           onClick={() => handleAddProduct(p)}
                           className={`group relative flex min-h-[136px] flex-col overflow-hidden rounded-xl border bg-surface p-3 transition-all duration-200 ${
                              available <= 0
                                 ? 'cursor-not-allowed border-red-500/20 opacity-60'
                                 : 'cursor-pointer border-slate-800 hover:-translate-y-0.5 hover:border-indigo-500/40 hover:shadow-xl hover:shadow-indigo-950/30'
                           }`}
                        >
                           <div className="flex items-start justify-between gap-1.5">
                              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-700/60 bg-slate-900/60 text-slate-300">
                                 <ProductIcon size={14} />
                              </div>
                              <span
                                 className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-bold leading-none ${stockTone}`}
                                 title={`${formatStock(available)} ${stockUnit} disponibles`}
                              >
                                 <span className={`h-1 w-1 rounded-full ${stockDot}`} />
                                 {available <= 0 ? 'Sin stock' : `${formatStock(available)} ${stockUnit}`}
                              </span>
                           </div>

                           <h4 className="mt-1.5 break-words text-xs font-semibold leading-snug text-textLight">{p.nombre}</h4>

                           <p className="mt-auto truncate font-mono text-[9px] uppercase tracking-wide text-slate-500">
                              {p.sku}
                              <span className="ml-1 font-sans normal-case tracking-normal">
                                 · {p.esBolsaAlimento ? `${formatStock(p.kilosPorBolsa)} kg` : p.esGenerico ? 'manual' : 'producto'}
                              </span>
                              {reservedUnits > 0 && (
                                 <span className="ml-1 text-indigo-400">· {formatStock(reservedUnits)} en carrito</span>
                              )}
                           </p>

                           <div className="mt-1.5 flex items-center justify-between gap-1.5 border-t border-slate-800/80 pt-1.5">
                              <p className="min-w-0 truncate text-[13px] font-extrabold text-primary">{formatCurrency(p.precioVenta)}</p>
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-800 text-slate-400 transition-colors group-hover:bg-primary group-hover:text-white">
                                 <Plus size={12} />
                              </span>
                           </div>
                        </div>
                     );
                  })
               )}
            </div>
         </div>

         {/* Barra flotante móvil */}
         <button
            type="button"
            onClick={() => setCartOpen(true)}
            className={`fixed inset-x-3 bottom-3 z-30 flex items-center justify-between gap-3 rounded-2xl border border-indigo-500/30 bg-slate-900/95 px-3.5 py-2.5 shadow-2xl shadow-black/60 backdrop-blur transition-all duration-300 md:hidden ${
               cartOpen ? 'pointer-events-none translate-y-24 opacity-0' : 'translate-y-0 opacity-100'
            }`}
         >
            <div className="flex items-center gap-2.5">
               <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
                  <ShoppingCart size={18} />
                  {cartItems.length > 0 && (
                     <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-500 px-1 text-[9px] font-bold text-white">
                        {cartItems.length}
                     </span>
                  )}
               </div>
               <div className="text-left">
                  <p className="text-[10px] uppercase tracking-wider text-textMuted">Total</p>
                  <p className="text-sm font-bold text-textLight">{formatCurrency(cartTotal)}</p>
               </div>
            </div>
            <span className="rounded-lg bg-indigo-500 px-3 py-2 text-xs font-bold text-white">Ver ticket</span>
         </button>

         {/* Backdrop móvil */}
         <div
            className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 md:hidden ${
               cartOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
            onClick={() => setCartOpen(false)}
         />

         {/* Columna Derecha - Carrito / Ticket (rail en desktop, hoja inferior en móvil) */}
         <aside
            className={`fixed inset-x-0 bottom-0 z-50 flex max-h-[88vh] flex-col overflow-hidden rounded-t-3xl border border-slate-800 bg-surface shadow-2xl shadow-black/60 transition-transform duration-300 ease-out md:static md:z-auto md:h-full md:max-h-none md:w-[340px] md:translate-y-0 md:shrink-0 md:rounded-2xl md:shadow-lg md:shadow-slate-950/30 lg:w-[356px] xl:w-[372px] ${
               cartOpen ? 'translate-y-0' : 'translate-y-full'
            }`}
         >
            <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-slate-700 md:hidden" />

            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
               <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
                     <ShoppingCart size={17} />
                  </div>
                  <div>
                     <p className="text-sm font-bold leading-none text-textLight">Ticket de venta</p>
                     <p className="mt-1 text-[10px] text-textMuted">
                        {cartItems.length === 0
                           ? 'Sin productos'
                           : `${cartItems.length} ${cartItems.length === 1 ? 'línea' : 'líneas'} cargada${cartItems.length === 1 ? '' : 's'}`}
                     </p>
                  </div>
               </div>
               <div className="flex items-center gap-1">
                  {cartItems.length > 0 && (
                     <button
                        type="button"
                        onClick={clearCart}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-500/10 hover:text-red-400"
                        title="Vaciar carrito"
                     >
                        <Trash2 size={14} />
                     </button>
                  )}
                  <button
                     type="button"
                     onClick={() => setCartOpen(false)}
                     className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-800 hover:text-textLight md:hidden"
                     title="Cerrar"
                  >
                     <X size={16} />
                  </button>
               </div>
            </div>

            {/* Items del Carrito */}
            <div className="custom-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-3">
               {cartItems.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                     <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/60 text-slate-600">
                        <ShoppingCart size={26} />
                     </div>
                     <p className="mt-3 text-sm font-semibold text-textLight">El carrito está vacío</p>
                     <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-textMuted">
                        Agregá productos del catálogo para comenzar una venta.
                     </p>
                  </div>
               ) : (
                  cartItems.map((item) => (
                     <div key={item.cartItemId} className="rounded-xl border border-slate-800/80 bg-background/60 p-2.5">
                        <div className="flex items-start justify-between gap-2">
                           <p className="min-w-0 flex-1 truncate text-[13px] font-medium leading-snug text-textLight">{item.nombre}</p>
                           <button
                              onClick={() => removeFromCart(item.cartItemId)}
                              className="-mr-1 shrink-0 rounded-md p-1 text-slate-500 transition-colors hover:bg-red-500/10 hover:text-red-400"
                              title="Quitar del carrito"
                           >
                              <X size={13} />
                           </button>
                        </div>
                        <p className="mt-0.5 truncate text-[10px] text-textMuted">
                           {formatCurrency(item.precioVenta)} c/u
                           {item.esVentaSuelta && item.kilosVendidos
                              ? ` · ${formatStock(item.kilosVendidos)} kg`
                              : ''}
                        </p>

                        <div className="mt-2 flex items-center justify-between gap-2">
                           <div className="flex items-center gap-1 rounded-lg bg-slate-800/80 p-1">
                              <button
                                 onClick={() => updateQuantity(item.cartItemId, item.cantidad - 1)}
                                 className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-700 text-white transition-colors hover:bg-slate-600"
                              >
                                 <Minus size={12} />
                              </button>
                              <span className="w-6 text-center text-xs font-bold text-textLight">{item.cantidad}</span>
                              <button
                                 onClick={() => updateQuantity(item.cartItemId, item.cantidad + 1)}
                                 disabled={!item.esVentaSuelta && item.cantidad >= item.stockMaximo}
                                 className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-700 text-white transition-colors hover:bg-slate-600 disabled:opacity-40"
                              >
                                 <Plus size={12} />
                              </button>
                           </div>
                           <span className="text-sm font-bold text-primary">{formatCurrency(item.subtotal)}</span>
                        </div>
                     </div>
                  ))
               )}
            </div>

            {/* Totales y Pago */}
            <div className="shrink-0 border-t border-slate-800 bg-slate-900/70 px-4 py-3">
               <div className="flex items-center justify-between text-xs text-textMuted">
                  <span>Subtotal</span>
                  <span className="font-medium text-textLight">{formatCurrency(cartSubtotal)}</span>
               </div>

               <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-textMuted">
                  <span className="flex items-center gap-1.5">Descuento</span>
                  <div className="flex items-center gap-1">
                     <div className="relative">
                        <input
                           type="number"
                           min="0" max="100"
                           value={discount}
                           onChange={(e) => setDiscount(Number(e.target.value))}
                           className="h-8 w-16 rounded-lg border border-slate-700 bg-surface px-2 pr-5 text-right text-xs font-semibold text-textLight focus:border-primary focus:outline-none"
                        />
                        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-500">%</span>
                     </div>
                  </div>
               </div>

               <div className="mt-2 flex items-end justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-textMuted">Total</span>
                  <span className="text-2xl font-black tracking-tight text-textLight">{formatCurrency(cartTotal)}</span>
               </div>

               <div className="mt-3 grid grid-cols-3 gap-1.5">
                  {PAYMENT_METHODS.map(({ id, label, icon }) => (
                     <button
                        key={id}
                        type="button"
                        onClick={() => setMetodoPago(id)}
                        className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2 text-[10px] font-semibold transition-colors ${
                           metodoPago === id
                              ? 'border-indigo-500/50 bg-indigo-500/15 text-indigo-300'
                              : 'border-slate-700/70 bg-surface text-textMuted hover:border-slate-600 hover:text-textLight'
                        }`}
                     >
                        {React.createElement(icon, { size: 15 })}
                        {label}
                     </button>
                  ))}
               </div>

               {metodoPago === 'efectivo' && (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                     <div>
                        <label className="text-[10px] text-textMuted">Recibido</label>
                        <div className="relative mt-1">
                           <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-500">$</span>
                           <input
                              type="number"
                              value={montoRecibido}
                              onChange={handleMontoChange}
                              className="h-9 w-full rounded-lg border border-slate-700 bg-surface pl-6 pr-2 text-sm font-semibold text-textLight focus:border-primary focus:outline-none"
                              placeholder="0"
                           />
                        </div>
                     </div>
                     <div>
                        <label className="text-[10px] text-textMuted">Vuelto</label>
                        <div className={`mt-1 flex h-9 items-center justify-end rounded-lg border px-2.5 text-sm font-bold ${
                           vueltoCalculado < 0 ? 'border-red-500/40 bg-red-500/10 text-red-400' : 'border-slate-800 bg-surface text-emerald-400'
                        }`}>
                           {vueltoCalculado < 0 ? 'Monto inválido' : formatCurrency(vueltoCalculado)}
                        </div>
                     </div>
                  </div>
               )}

               <button
                  type="button"
                  onClick={() => setNotesOpen((prev) => !prev)}
                  className="mt-2.5 flex w-full items-center justify-between rounded-lg border border-slate-800 bg-surface/60 px-2.5 py-1.5 text-[11px] text-textMuted transition-colors hover:text-textLight"
               >
                  <span className="flex items-center gap-1.5">
                     <StickyNote size={12} />
                     {notas ? 'Nota agregada' : 'Agregar nota'}
                  </span>
                  <ChevronUp size={12} className={`transition-transform ${notesOpen ? '' : 'rotate-180'}`} />
               </button>
               {notesOpen && (
                  <input
                     type="text"
                     value={notas}
                     onChange={(e) => setNotas(e.target.value)}
                     placeholder="Ej: cliente regular, entrega a domicilio..."
                     className="mt-1.5 h-9 w-full rounded-lg border border-slate-700 bg-surface px-2.5 text-xs text-textLight placeholder:text-slate-600 focus:border-primary focus:outline-none"
                  />
               )}

               <div className="mt-3 flex gap-2">
                  <button
                     type="button"
                     onClick={() => setShowBudgetModal(true)}
                     disabled={cartItems.length === 0}
                     className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs font-bold text-amber-400 transition-colors hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                     <FileText size={14} />
                     Presupuesto
                  </button>
                  <button
                     type="button"
                     onClick={handleCheckout}
                     disabled={cartItems.length === 0 || loading || (metodoPago === 'efectivo' && montoRecibido && parseFloat(montoRecibido) < cartTotal)}
                     className="flex h-11 flex-[1.6] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-xs font-bold uppercase tracking-wide text-white shadow-lg shadow-emerald-500/20 transition-all hover:from-emerald-600 hover:to-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                     <CheckCircle size={15} />
                     Confirmar venta
                  </button>
               </div>
            </div>
         </aside>

         {/* Modal Presupuesto */}
         {showBudgetModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => setShowBudgetModal(false)}>
               <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-surface shadow-2xl" onClick={e => e.stopPropagation()}>
                  <div className="flex items-center justify-between border-b border-slate-800 p-5">
                     <h3 className="flex items-center gap-2 text-lg font-bold text-amber-400">
                        <FileText size={18} /> Presupuestar
                     </h3>
                     <button onClick={() => setShowBudgetModal(false)} className="text-textMuted hover:text-textLight">
                        <X size={18} />
                     </button>
                  </div>
                  <div className="space-y-4 p-5">
                     <input type="text" placeholder="Nombre del cliente" value={budgetName}
                        onChange={e => setBudgetName(e.target.value)}
                        className="w-full rounded-lg border border-slate-700 bg-background px-3 py-2 text-sm text-textLight focus:border-amber-500 focus:outline-none" />
                     <input type="tel" placeholder="Teléfono (para WhatsApp)" value={budgetPhone}
                        onChange={e => setBudgetPhone(e.target.value)}
                        className="w-full rounded-lg border border-slate-700 bg-background px-3 py-2 text-sm text-textLight focus:border-amber-500 focus:outline-none" />
                     <textarea placeholder="Notas (opcional)" value={budgetNotas}
                        onChange={e => setBudgetNotas(e.target.value)} rows={2}
                        className="w-full resize-none rounded-lg border border-slate-700 bg-background px-3 py-2 text-sm text-textLight focus:border-amber-500 focus:outline-none" />
                  </div>
                  <div className="flex gap-3 border-t border-slate-800 p-5">
                     <button onClick={() => setShowBudgetModal(false)}
                        className="flex-1 rounded-lg border border-slate-700 py-2.5 text-sm font-medium text-textMuted transition-colors hover:text-textLight">
                        Cancelar
                     </button>
                     <button onClick={() => { handleBudget(); setShowBudgetModal(false); }}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-amber-500 py-2.5 text-sm font-bold text-white shadow-lg shadow-amber-500/20 transition-colors hover:bg-amber-600">
                        <FileText size={16} /> Crear Presupuesto
                     </button>
                  </div>
               </div>
            </div>
         )}

         {/* Modal Ticket */}
         {showModal && ticketData && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm print:block print:bg-white print:p-0">
               <div className="flex max-h-[92vh] w-full max-w-sm flex-col overflow-hidden rounded-2xl bg-white text-black shadow-2xl print:max-h-none print:w-[80mm] print:border-none print:shadow-none">
                  {/* BANNER NOTIFICACION EXITO (NO IMPRIMIBLE) */}
                  <div className="no-print flex shrink-0 items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-emerald-600 py-3 text-sm font-bold text-white">
                     <CheckCircle size={19} /> ¡Venta registrada exitosamente!
                  </div>

                  {/* Contenido Imprimible */}
                  <div ref={printRef} className="ticket-content shrink-0 overflow-y-auto bg-white p-6 font-mono print:w-[80mm] print:p-0 print:text-[12px]">
                     <div className="mb-4 text-center">
                        <h2 className="text-xl font-bold uppercase tracking-wide">MASCOTIENDA</h2>
                        <p className="text-xs">Comprobante de venta</p>
                        <p className="mt-2 inline-block rounded bg-gray-200 px-2 py-1 text-xs font-bold print:block print:w-full print:border-y print:border-black print:bg-transparent">
                           TICKET NO: {ticketData.numeroTicket}
                        </p>
                     </div>

                     <div className="mb-3 flex justify-between border-b border-t border-dashed border-gray-300 py-2 text-xs">
                        <span>{new Date(ticketData.fecha).toLocaleDateString('es-AR')}</span>
                        <span>{new Date(ticketData.fecha).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}</span>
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
                           {ticketData.items.map((item, idx) => (
                              <tr key={idx} className="border-b border-gray-100 align-top last:border-0">
                                 <td className="py-1 font-bold">{item.cantidad}x</td>
                                 <td className="max-w-[120px] truncate py-1 pr-1">{item.producto.nombre}</td>
                                 <td className="whitespace-nowrap py-1 text-right">{formatCurrency(item.subtotal)}</td>
                              </tr>
                           ))}
                        </tbody>
                     </table>

                     <div className="space-y-1 border-t border-dashed border-gray-300 pt-2 text-right text-sm">
                        <p>Subtotal: {formatCurrency(ticketData.subtotal)}</p>
                        {ticketData.descuento > 0 && <p>Desc {ticketData.descuento}%: -{formatCurrency(ticketData.subtotal * ticketData.descuento / 100)}</p>}
                        <p className="mt-2 text-lg font-bold">TOTAL: {formatCurrency(ticketData.totalFinal)}</p>
                     </div>

                     <div className="mt-4 space-y-1 border-t border-gray-100 pt-2 text-right text-xs">
                        <p>Pago: <span className="font-bold uppercase">{ticketData.metodoPago}</span></p>
                        <p>Recibido: {formatCurrency(ticketData.montoPagado)}</p>
                        <p>Vuelto: {formatCurrency(ticketData.vuelto)}</p>
                     </div>

                     {ticketData.notas && (
                        <div className="mt-3 border-t border-gray-100 pt-2 text-xs">
                           <p className="font-bold">Notas:</p>
                           <p className="mt-0.5 text-gray-600">{ticketData.notas}</p>
                        </div>
                     )}

                     <div className="mt-6 text-center text-xs">
                        <p>Cajero: {ticketData.empleado?.nombre || user?.nombre}</p>
                        <p className="mt-2 text-[10px] text-gray-500">¡Gracias por su compra!</p>
                     </div>
                  </div>

                  {/* Botonera No Imprimible */}
                  <div className="no-print mt-auto flex shrink-0 flex-col gap-2.5 border-t border-gray-200 bg-slate-100 p-4">
                     <div className="flex gap-2.5">
                        <button
                           onClick={printTicket}
                           className="flex flex-1 items-center justify-center rounded-xl bg-slate-800 py-3 text-sm font-bold text-white transition-colors hover:bg-black"
                        >
                           <Printer size={17} className="mr-2" />
                           Imprimir
                        </button>
                        <button
                           onClick={handleNextSale}
                           className="flex flex-1 items-center justify-center rounded-xl bg-emerald-500 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition-colors hover:bg-emerald-600"
                        >
                           <CheckCircle size={17} className="mr-2" />
                           Siguiente
                        </button>
                     </div>
                     <button
                        onClick={handleCancelLastSale}
                        className="flex w-full items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10 py-2 text-xs font-bold text-red-500 transition-colors hover:bg-red-500/20"
                     >
                        <XCircle size={16} className="mr-2" />
                        Anular esta venta (deshacer)
                     </button>
                  </div>
               </div>
            </div>
         )}

         {/* Modal Interactivo de Producto Custom */}
         {activeCustomProduct && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
               <div className="flex w-full max-w-md flex-col rounded-2xl border border-slate-700 bg-surface p-6 shadow-2xl">
                  <div className="mb-4 flex items-center justify-between">
                     <h3 className="text-xl font-bold text-textLight">{activeCustomProduct.product.nombre}</h3>
                     <button onClick={() => setActiveCustomProduct(null)} className="text-textMuted hover:text-textLight"><XCircle size={24} /></button>
                  </div>

                  {activeCustomProduct.type === 'generic' && (
                     <div className="space-y-4">
                        <label className="block text-sm font-medium text-textMuted">Ingrese el precio a cobrar por este artículo</label>
                        <div className="relative">
                           <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">$</span>
                           <input
                              type="number"
                              min="0"
                              value={customPriceInput}
                              onChange={(e) => setCustomPriceInput(e.target.value)}
                              className="w-full rounded-xl border border-slate-700 bg-background py-3 pl-8 pr-4 text-lg font-bold text-textLight focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
                              placeholder="0.00"
                              autoFocus
                           />
                        </div>
                        <button
                           onClick={() => {
                              const val = parseFloat(customPriceInput);
                              if (!val || val <= 0) return toast.error('Ingrese un valor válido');
                              const added = addToCart(activeCustomProduct.product, {
                                 esGenerico: true,
                                 precioVenta: val
                              });
                              if (added) setActiveCustomProduct(null);
                           }}
                           className="mt-4 w-full rounded-xl bg-primary py-3 font-bold text-white shadow-lg shadow-primary/20 transition-colors hover:bg-primaryDark"
                        >Agregar al Carrito</button>
                     </div>
                  )}

                  {activeCustomProduct.type === 'food' && (
                     <div className="space-y-4">
                        <div className="mb-2 grid grid-cols-2 gap-3">
                           <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-2">
                              <p className="text-[10px] font-bold uppercase text-textMuted">Costo Bolsa</p>
                              <p className="text-sm font-bold text-slate-300">{formatCurrency(activeCustomProduct.product.precioCompra)}</p>
                           </div>
                           <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-2 text-right">
                              <p className="text-[10px] font-bold uppercase text-textMuted">Venta Bolsa</p>
                              <p className="text-sm font-bold text-primary">{formatCurrency(activeCustomProduct.product.precioVenta)}</p>
                           </div>
                        </div>

                        <div>
                           <div className="mb-1 flex items-center justify-between">
                              <label className="text-xs font-bold uppercase text-textMuted">Margen de Ganancia (%)</label>
                              <span className="font-mono text-xs font-bold text-primary">{modalMargin}%</span>
                           </div>
                           <input
                              type="range"
                              min="0" max="100" step="1"
                              value={modalMargin}
                              onChange={(e) => setModalMargin(Number(e.target.value))}
                              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-primary"
                           />
                        </div>

                        <hr className="border-slate-800" />

                        <p className="text-sm text-textMuted">Seleccione el tipo de fraccionamiento</p>

                        <div className="flex rounded-xl bg-slate-800 p-1">
                           <button onClick={() => setFoodSaleType('kilos')} className={`flex-1 rounded-lg py-2 text-sm font-bold transition-colors ${foodSaleType === 'kilos' ? 'bg-primary text-white' : 'text-textMuted hover:text-textLight'}`}>Por Kilos</button>
                           <button onClick={() => setFoodSaleType('money')} className={`flex-1 rounded-lg py-2 text-sm font-bold transition-colors ${foodSaleType === 'money' ? 'bg-primary text-white' : 'text-textMuted hover:text-textLight'}`}>Por Importe ($)</button>
                        </div>

                        <div className="relative">
                           {foodSaleType === 'money' && <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-slate-400">$</span>}
                           <input
                              type="number"
                              min="0.01" step="0.01"
                              value={foodInputValue}
                              onChange={(e) => setFoodInputValue(e.target.value)}
                              className={`w-full rounded-xl border border-slate-700 bg-background ${foodSaleType === 'money' ? 'pl-8' : 'pl-4'} py-3 pr-16 text-lg font-bold text-textLight focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary`}
                              placeholder={foodSaleType === 'money' ? '0.00' : '0.000'}
                              autoFocus
                           />
                           {foodSaleType === 'kilos' && <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">Kg</span>}
                        </div>

                        <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 text-sm text-textMuted">
                           {(() => {
                              const val = parseFloat(foodInputValue) || 0;
                              const p = activeCustomProduct.product;
                              const pricePerKg = (p.precioVenta / p.kilosPorBolsa) * (1 + (modalMargin / 100));
                              if (val <= 0) return "Ingrese un valor para calcular...";
                              if (foodSaleType === 'kilos') {
                                 return <div className="flex items-center justify-between text-base"><span>Total a cobrar:</span> <strong className="text-xl text-emerald-400">{formatCurrency(val * pricePerKg)}</strong></div>;
                              } else {
                                 return <div className="flex items-center justify-between text-base"><span>Equivale a:</span> <strong className="text-xl text-primary">{(val / pricePerKg).toFixed(3)} Kg</strong></div>;
                              }
                           })()}
                        </div>

                        <div className="mt-4 flex gap-3">
                           <button
                              onClick={() => {
                                 const added = addToCart(activeCustomProduct.product);
                                 if (added) setActiveCustomProduct(null);
                              }}
                              className="flex-1 rounded-xl border border-slate-700 py-3 text-xs font-bold text-textLight transition-colors hover:bg-slate-800"
                           >Normal (Bolsa)</button>

                           <button
                              onClick={() => {
                                 const val = parseFloat(foodInputValue);
                                 if (!val || val <= 0) return toast.error('Ingrese un valor válido');
                                 const p = activeCustomProduct.product;
                                 const pricePerKg = (p.precioVenta / p.kilosPorBolsa) * (1 + (modalMargin / 100));

                                 let kilos = 0;
                                 let subtotal = 0;
                                 if (foodSaleType === 'kilos') {
                                    kilos = val;
                                    subtotal = val * pricePerKg;
                                 } else {
                                    subtotal = val;
                                    kilos = val / pricePerKg;
                                 }

                                 const added = addToCart(p, {
                                    esVentaSuelta: true,
                                    stockDeduction: 0,
                                    kilosVendidos: kilos,
                                    subtotal: subtotal,
                                    precioVenta: subtotal,
                                    nombrePersonalizado: `${p.nombre} (${kilos.toFixed(3)} Kg)`
                                 });
                                 if (added) setActiveCustomProduct(null);
                              }}
                              className="flex-1 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition-colors hover:bg-emerald-600"
                           >Vender Suelto</button>
                        </div>
                     </div>
                  )}
               </div>
            </div>
         )}
      </div>
   );
};

export default POS;
