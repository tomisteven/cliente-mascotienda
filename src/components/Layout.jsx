import { useState, useContext } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Tags,
  History,
  BarChart3,
  PieChart,
  ArrowRightLeft,
  Users,
  LogOut,
  Menu,
  X,
  TrendingUp,
  FolderKanban,
  FileText,
  Info,
  CheckCircle,
  Sparkles,
  BarChart,
  Building2,
  ShoppingBag,
  PackageX,
  Globe,
  Store
} from 'lucide-react';

const UPDATES = [
  {
    version: '2.1.0',
    title: 'Catálogo Público',
    icon: Globe,
    items: [
      'Nueva página /catalogo accesible sin iniciar sesión',
      'Landing moderna con todos los productos, precios y stock',
      'Buscador y filtro por categoría',
      'Compartí el enlace con tus clientes para que vean el catálogo online'
    ]
  },
  {
    version: '2.0.0',
    title: 'Nuevo Módulo: Gestión',
    icon: Building2,
    items: [
      'Proveedores: registro con contacto, teléfono, email y CBU',
      'Órdenes de Compra: creación con productos, cantidades y precios. Al recibirlas se actualiza el stock automáticamente',
      'Gastos Operativos: registro de gastos diarios categorizados (alquiler, servicios, insumos, etc.)',
      'Clientes: base de datos de clientes con teléfono y dirección'
    ]
  },
  {
    version: '2.0.0',
    title: 'Presupuestos',
    icon: FileText,
    items: [
      'Botón "Presupuestar" en el Punto de Venta para crear cotizaciones sin efectuar la venta',
      'Sección "Presupuestos" en el menú con listado completo',
      'Envía el presupuesto al cliente por WhatsApp con el detalle de productos y total',
      'Posibilidad de convertir un presupuesto en venta directamente'
    ]
  },
  {
    version: '1.4.0',
    title: 'R - Ventas (Estadísticas de Ventas)',
    icon: BarChart,
    items: [
      'Ranking completo de productos más vendidos a menos vendidos',
      'Desglose por unidad/bolsa vs venta suelta por kilo',
      'Ganancia y margen por cada producto',
      'Filtro por categoría con botones interactivos',
      'Top 10 en gráfico de barras',
      'Exportación a CSV'
    ]
  },
  {
    version: '1.3.0',
    title: 'Productos sin Movimiento',
    icon: PackageX,
    items: [
      'Detecta productos que no se vendieron en los últimos 3 meses',
      'Badge en la cabecera de Productos con la cantidad',
      'Modal con listado completo para revisar inventario estancado'
    ]
  },
  {
    version: '1.2.0',
    title: 'Mejoras en Ventas',
    icon: ShoppingBag,
    items: [
      'Desglose de ventas por unidad y por kilo en todo el sistema',
      'Filtro de categorías como botones en R - Ventas',
      'Números formateados sin decimales innecesarios'
    ]
  }
];

const LS_KEY = 'mascotienda_changelog_dismissed';

const Layout = () => {
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showChangelog, setShowChangelog] = useState(() => !localStorage.getItem(LS_KEY));
  const [dontShowAgain, setDontShowAgain] = useState(false);

  const handleCloseChangelog = () => {
    if (dontShowAgain) {
      localStorage.setItem(LS_KEY, 'true');
    }
    setShowChangelog(false);
  };

  const menuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Punto de Venta', path: '/pos', icon: ShoppingCart },
    { name: 'Productos', path: '/products', icon: Package },
    { name: 'Categorías', path: '/categories', icon: Tags },
    { name: 'Ventas', path: '/sales', icon: History },
    { name: 'R - Ventas', path: '/rventas', icon: TrendingUp },
    { name: 'Presupuestos', path: '/presupuestos', icon: FileText },
    { name: 'Gestión', path: '/gestion', icon: FolderKanban },
    { name: 'Stock', path: '/stock', icon: ArrowRightLeft },
    { name: 'Reportes', path: '/reports', icon: BarChart3 },
    { name: 'Estadísticas', path: '/statistics', icon: PieChart },
  ];

  if (user?.rol === 'admin') {
    menuItems.push({ name: 'Usuarios', path: '/users', icon: Users });
  }

  return (
    <div className="relative h-screen overflow-hidden bg-background">
      {/* Backdrop mobile */}
      <div
        className={`fixed inset-0 z-30 bg-black/60 backdrop-blur-sm transition-opacity duration-300 md:hidden ${
          sidebarOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Toggle mobile */}
      <button
        type="button"
        onClick={() => setSidebarOpen((prev) => !prev)}
        aria-label={sidebarOpen ? 'Cerrar menú' : 'Abrir menú'}
        className="fixed right-4 top-4 z-50 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-surface/90 text-textLight shadow-lg shadow-black/40 backdrop-blur transition-colors hover:bg-slate-700/80 md:hidden"
      >
        {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Sidebar */}
      <aside
        className={`group fixed inset-y-0 left-0 z-40 flex h-full w-64 flex-col border-r border-slate-800/80 bg-surface shadow-2xl shadow-slate-950/40 transition-transform duration-300 ease-out md:z-30 md:w-[76px] md:translate-x-0 md:shadow-none md:transition-[width,box-shadow] md:hover:w-64 md:hover:shadow-2xl md:hover:shadow-slate-950/60 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Marca */}
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-800/80 px-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/20">
            <Store size={19} />
          </div>
          <div className="min-w-0 overflow-hidden whitespace-nowrap transition-all duration-300 md:max-w-0 md:opacity-0 md:group-hover:max-w-[170px] md:group-hover:opacity-100">
            <p className="text-[15px] font-extrabold leading-tight tracking-tight text-textLight">Mascotienda</p>
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-500">Gestión integral</p>
          </div>
        </div>

        {/* Navegación */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-2 py-4 custom-scrollbar">
          <ul className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname.startsWith(item.path);
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    title={item.name}
                    className={`group/item relative flex items-center gap-3 rounded-xl px-4 py-[9px] transition-colors ${
                      isActive
                        ? 'bg-primary/10 text-primary'
                        : 'text-textMuted hover:bg-slate-800/60 hover:text-textLight'
                    }`}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-primary" />
                    )}
                    <Icon
                      size={19}
                      className={`shrink-0 transition-colors ${
                        isActive ? 'text-primary' : 'text-slate-500 group-hover/item:text-textLight'
                      }`}
                    />
                    <span className="overflow-hidden whitespace-nowrap text-[13px] font-medium transition-all duration-300 md:max-w-0 md:opacity-0 md:group-hover:max-w-[150px] md:group-hover:opacity-100">
                      {item.name}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Usuario */}
        <div className="shrink-0 border-t border-slate-800/80 p-2">
          <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-[12px] font-bold text-white">
              {user?.nombre?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 overflow-hidden whitespace-nowrap transition-all duration-300 md:max-w-0 md:opacity-0 md:group-hover:max-w-[110px] md:group-hover:opacity-100">
              <p className="truncate text-xs font-semibold leading-tight text-textLight">{user?.nombre}</p>
              <p className="flex items-center gap-1 text-[10px] capitalize text-textMuted">
                <span className={`h-1 w-1 rounded-full ${user?.rol === 'admin' ? 'bg-amber-400' : 'bg-blue-400'}`} />
                {user?.rol === 'admin' ? 'Admin' : 'Empleado'}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-0.5 overflow-hidden transition-all duration-300 md:max-w-0 md:opacity-0 md:group-hover:max-w-[80px] md:group-hover:opacity-100">
              <button
                type="button"
                onClick={() => setShowChangelog(true)}
                className="relative flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-primary"
                title="Novedades"
              >
                <Info size={15} />
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
              </button>
              <button
                type="button"
                onClick={logout}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-red-400/70 transition-colors hover:bg-red-500/10 hover:text-red-400"
                title="Cerrar sesión"
              >
                <LogOut size={15} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Contenido */}
      <main className="h-full overflow-y-auto px-4 pb-4 pt-16 transition-[padding] duration-300 md:ml-[76px] md:p-6 lg:p-7">
        <Outlet />
      </main>

      {/* Changelog Modal */}
      {showChangelog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={() => handleCloseChangelog()}>
          <div className="bg-surface w-full max-w-lg max-h-[85vh] rounded-2xl border border-slate-700 shadow-2xl flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                  <Sparkles className="text-primary" size={22} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-textLight">Novedades</h2>
                  <p className="text-xs text-textMuted">Últimas actualizaciones del sistema</p>
                </div>
              </div>
              <button onClick={handleCloseChangelog} className="text-textMuted hover:text-textLight p-1">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {UPDATES.map((update, idx) => {
                const Icon = update.icon;
                const isFirst = idx === 0;
                return (
                  <div key={idx} className={`${!isFirst ? 'pt-6 border-t border-slate-800' : ''}`}>
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        isFirst ? 'bg-primary/20 text-primary' : 'bg-slate-800 text-textMuted'
                      }`}>
                        <Icon size={18} />
                      </div>
                      <div>
                        <p className={`text-xs font-bold uppercase tracking-wider ${
                          isFirst ? 'text-primary' : 'text-textMuted'
                        }`}>{update.version}</p>
                        <h3 className="font-bold text-textLight">{update.title}</h3>
                      </div>
                      {isFirst && (
                        <span className="ml-auto bg-primary/20 text-primary text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">Nuevo</span>
                      )}
                    </div>
                    <ul className="space-y-2 ml-1">
                      {update.items.map((item, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-textMuted">
                          <CheckCircle size={14} className="text-emerald-400 mt-0.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>

            <div className="p-6 border-t border-slate-800 shrink-0">
              <label className="flex items-center gap-3 cursor-pointer mb-4">
                <input
                  type="checkbox"
                  checked={dontShowAgain}
                  onChange={(e) => setDontShowAgain(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-600 bg-background text-primary focus:ring-primary/30"
                />
                <span className="text-sm text-textMuted">No volver a mostrar al iniciar sesión</span>
              </label>
              <button
                onClick={handleCloseChangelog}
                className="w-full py-3 rounded-xl bg-primary hover:bg-primaryDark text-white font-bold transition-colors shadow-lg shadow-primary/20"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;
