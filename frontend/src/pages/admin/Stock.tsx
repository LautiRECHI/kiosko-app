import { useEffect, useState } from "react";
import api from "../../api/client";
import Sidebar from "../../components/Sidebar";

interface StockItem {
  id: string;
  varianteId: string;
  cantidad: number;
  stockMinimo: number;
  variante: {
    sabor_tipo: string;
    precio: number;
    producto: { nombre: string; categoria: string };
  };
}

interface Movimiento {
  id: string;
  tipo: "ingreso" | "ajuste" | "venta" | "importacion";
  cantidad: number;
  stockResultante: number;
  motivo: string | null;
  createdAt: string;
  variante: { sabor_tipo: string; producto: { nombre: string } };
  usuario: { nombre: string } | null;
}

interface PageMovimientos {
  movimientos: Movimiento[];
  total: number;
  pagina: number;
  totalPaginas: number;
}

const BADGE: Record<string, string> = {
  ingreso: "bg-green-50 text-green-700",
  ajuste: "bg-amber-50 text-amber-700",
  venta: "bg-blue-50 text-blue-700",
  importacion: "bg-purple-50 text-purple-700",
};

export default function Stock() {
  const [tab, setTab] = useState<"inventario" | "historial">("inventario");
  const [stock, setStock] = useState<StockItem[]>([]);
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState<"todos" | "bajo" | "ok">("todos");

  // Modal ajuste
  const [ajusteItem, setAjusteItem] = useState<StockItem | null>(null);
  const [ajusteCantidad, setAjusteCantidad] = useState("");
  const [ajusteMotivo, setAjusteMotivo] = useState("");
  const [ajustando, setAjustando] = useState(false);
  const [ajusteError, setAjusteError] = useState<string | null>(null);

  // Historial
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [movPage, setMovPage] = useState<PageMovimientos | null>(null);
  const [movCargando, setMovCargando] = useState(false);
  const [movPagina, setMovPagina] = useState(1);
  const [movTipo, setMovTipo] = useState("");
  const [movDesde, setMovDesde] = useState("");
  const [movHasta, setMovHasta] = useState("");
  const [movVarianteId, setMovVarianteId] = useState("");

  const cargarStock = () => {
    setCargando(true);
    api.get("/stock")
      .then((res) => setStock(res.data))
      .catch(() => setStock([]))
      .finally(() => setCargando(false));
  };

  const cargarMovimientos = (pagina = 1) => {
    setMovCargando(true);
    const params = new URLSearchParams();
    if (movVarianteId) params.set("varianteId", movVarianteId);
    if (movTipo) params.set("tipo", movTipo);
    if (movDesde) params.set("desde", movDesde);
    if (movHasta) params.set("hasta", movHasta);
    params.set("pagina", String(pagina));
    api.get(`/stock/movimientos?${params}`)
      .then((res) => {
        setMovimientos(res.data.movimientos);
        setMovPage(res.data);
        setMovPagina(pagina);
      })
      .catch(() => setMovimientos([]))
      .finally(() => setMovCargando(false));
  };

  useEffect(() => { cargarStock(); }, []);
  useEffect(() => { if (tab === "historial") cargarMovimientos(1); }, [tab]);

  const verHistorialVariante = (varianteId: string) => {
    setMovVarianteId(varianteId);
    setMovTipo("");
    setMovDesde("");
    setMovHasta("");
    setTab("historial");
    setTimeout(() => cargarMovimientos(1), 0);
  };

  const confirmarAjuste = async () => {
    if (!ajusteItem) return;
    const cant = parseInt(ajusteCantidad);
    if (isNaN(cant) || cant === 0) { setAjusteError("La cantidad debe ser distinta de 0"); return; }
    if (!ajusteMotivo.trim()) { setAjusteError("El motivo es obligatorio"); return; }
    setAjustando(true);
    setAjusteError(null);
    try {
      await api.post("/stock/ajuste", {
        varianteId: ajusteItem.varianteId,
        cantidad: cant,
        motivo: ajusteMotivo.trim(),
      });
      setAjusteItem(null);
      setAjusteCantidad("");
      setAjusteMotivo("");
      cargarStock();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setAjusteError(e?.response?.data?.error ?? "Error al ajustar stock");
    } finally {
      setAjustando(false);
    }
  };

  const bajosMinimo = stock.filter((s) => s.cantidad <= s.stockMinimo);
  const enOrden = stock.filter((s) => s.cantidad > s.stockMinimo);
  const filtrados = filtro === "bajo" ? bajosMinimo : filtro === "ok" ? enOrden : stock;

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar active="Stock" />

      <main className="flex-1 px-8 py-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-medium text-gray-800">Stock</h1>
            <p className="text-sm text-gray-400 mt-1">Control de inventario</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 border-b border-gray-100">
          {(["inventario", "historial"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px ${
                tab === t
                  ? "border-primary text-primary-dark"
                  : "border-transparent text-gray-400 hover:text-gray-600"
              }`}
            >
              {t === "inventario" ? "Inventario" : "Historial"}
            </button>
          ))}
        </div>

        {tab === "inventario" && (
          <>
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-white border border-gray-100 rounded-xl p-5">
                <div className="text-xs text-gray-400 mb-2">Total productos</div>
                <div className="text-2xl font-medium text-gray-800">{stock.length}</div>
              </div>
              <div className="bg-white border border-gray-100 rounded-xl p-5">
                <div className="text-xs text-gray-400 mb-2">Bajo mínimo</div>
                <div className={`text-2xl font-medium ${bajosMinimo.length > 0 ? "text-red-500" : "text-gray-800"}`}>
                  {bajosMinimo.length}
                </div>
              </div>
              <div className="bg-white border border-gray-100 rounded-xl p-5">
                <div className="text-xs text-gray-400 mb-2">En orden</div>
                <div className="text-2xl font-medium text-green-600">{enOrden.length}</div>
              </div>
            </div>

            <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
                {(["todos", "bajo", "ok"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFiltro(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      filtro === f ? "bg-primary text-white" : "text-gray-400 hover:text-gray-600"
                    }`}
                  >
                    {f === "todos" ? "Todos" : f === "bajo" ? "Bajo mínimo" : "En orden"}
                  </button>
                ))}
              </div>
              {cargando ? (
                <div className="px-5 py-8 text-center text-sm text-gray-400">Cargando...</div>
              ) : filtrados.length === 0 ? (
                <div className="px-5 py-8 text-center text-sm text-gray-400">No hay productos</div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">Producto</th>
                      <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">Categoría</th>
                      <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">Variante</th>
                      <th className="text-right px-5 py-3 text-xs text-gray-400 font-medium">Stock</th>
                      <th className="text-right px-5 py-3 text-xs text-gray-400 font-medium">Mínimo</th>
                      <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">Estado</th>
                      <th className="px-5 py-3"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtrados.map((item) => (
                      <tr key={item.id} className={`border-b border-gray-50 ${item.cantidad <= item.stockMinimo ? "bg-red-50" : ""}`}>
                        <td className="px-5 py-3 font-medium text-gray-700">{item.variante.producto.nombre}</td>
                        <td className="px-5 py-3 text-gray-500">{item.variante.producto.categoria}</td>
                        <td className="px-5 py-3 text-gray-500">{item.variante.sabor_tipo}</td>
                        <td className={`px-5 py-3 text-right font-medium ${item.cantidad <= item.stockMinimo ? "text-red-500" : "text-gray-800"}`}>
                          {item.cantidad}
                        </td>
                        <td className="px-5 py-3 text-right text-gray-400">{item.stockMinimo}</td>
                        <td className="px-5 py-3">
                          {item.cantidad <= item.stockMinimo ? (
                            <span className="bg-red-50 text-red-500 text-xs px-2 py-1 rounded-md">Reponer</span>
                          ) : (
                            <span className="bg-green-50 text-green-600 text-xs px-2 py-1 rounded-md">OK</span>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2 justify-end">
                            <button
                              onClick={() => verHistorialVariante(item.varianteId)}
                              className="text-xs text-gray-400 hover:text-primary transition-colors"
                            >
                              Historial
                            </button>
                            <button
                              onClick={() => { setAjusteItem(item); setAjusteCantidad(""); setAjusteMotivo(""); setAjusteError(null); }}
                              className="text-xs text-gray-500 hover:text-gray-800 border border-gray-200 rounded px-2 py-0.5 transition-colors"
                            >
                              Ajustar
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {tab === "historial" && (
          <div>
            {/* Filtros */}
            <div className="bg-white border border-gray-100 rounded-xl p-5 mb-4">
              <div className="grid grid-cols-4 gap-3 mb-3">
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Tipo</label>
                  <select
                    value={movTipo}
                    onChange={(e) => setMovTipo(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-primary"
                  >
                    <option value="">Todos</option>
                    <option value="ingreso">Ingreso</option>
                    <option value="ajuste">Ajuste</option>
                    <option value="venta">Venta</option>
                    <option value="importacion">Importación</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Desde</label>
                  <input
                    type="date"
                    value={movDesde}
                    onChange={(e) => setMovDesde(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Hasta</label>
                  <input
                    type="date"
                    value={movHasta}
                    onChange={(e) => setMovHasta(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <button
                    onClick={() => cargarMovimientos(1)}
                    className="flex-1 bg-primary text-white text-sm py-2 rounded-lg hover:bg-primary-dark transition-colors"
                  >
                    Buscar
                  </button>
                  {movVarianteId && (
                    <button
                      onClick={() => { setMovVarianteId(""); }}
                      className="text-xs text-gray-400 hover:text-gray-600 border border-gray-200 rounded-lg px-2 py-2"
                      title="Quitar filtro de variante"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
              {movVarianteId && (
                <div className="text-xs text-gray-400">
                  Filtrando por variante — <button onClick={() => setMovVarianteId("")} className="text-primary hover:underline">ver todos</button>
                </div>
              )}
            </div>

            {/* Tabla historial */}
            <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
              {movCargando ? (
                <div className="px-5 py-8 text-center text-sm text-gray-400">Cargando...</div>
              ) : movimientos.length === 0 ? (
                <div className="px-5 py-8 text-center text-sm text-gray-400">
                  No hay movimientos. Usá los filtros y presioná Buscar.
                </div>
              ) : (
                <>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-100">
                        <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">Fecha</th>
                        <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">Producto</th>
                        <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">Tipo</th>
                        <th className="text-right px-5 py-3 text-xs text-gray-400 font-medium">Cantidad</th>
                        <th className="text-right px-5 py-3 text-xs text-gray-400 font-medium">Resultante</th>
                        <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">Quién</th>
                        <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">Motivo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {movimientos.map((m) => (
                        <tr key={m.id} className="border-b border-gray-50 hover:bg-gray-50">
                          <td className="px-5 py-3 text-gray-500 text-xs whitespace-nowrap">
                            {new Date(m.createdAt).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}
                          </td>
                          <td className="px-5 py-3 text-gray-700">
                            {m.variante.producto.nombre}
                            <span className="text-gray-400 ml-1">{m.variante.sabor_tipo}</span>
                          </td>
                          <td className="px-5 py-3">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${BADGE[m.tipo] ?? "bg-gray-50 text-gray-500"}`}>
                              {m.tipo}
                            </span>
                          </td>
                          <td className={`px-5 py-3 text-right font-medium ${m.cantidad > 0 ? "text-green-600" : "text-red-500"}`}>
                            {m.cantidad > 0 ? `+${m.cantidad}` : m.cantidad}
                          </td>
                          <td className="px-5 py-3 text-right text-gray-800 font-medium">{m.stockResultante}</td>
                          <td className="px-5 py-3 text-gray-500 text-xs">{m.usuario?.nombre ?? "—"}</td>
                          <td className="px-5 py-3 text-gray-400 text-xs">{m.motivo ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* Paginación */}
                  {movPage && movPage.totalPaginas > 1 && (
                    <div className="px-5 py-4 border-t border-gray-100 flex items-center justify-between">
                      <span className="text-xs text-gray-400">
                        {movPage.total} movimientos · página {movPage.pagina} de {movPage.totalPaginas}
                      </span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => cargarMovimientos(movPagina - 1)}
                          disabled={movPagina <= 1}
                          className="text-xs text-gray-500 border border-gray-200 rounded px-3 py-1.5 hover:border-gray-400 disabled:opacity-40 transition-colors"
                        >
                          ← Anterior
                        </button>
                        <button
                          onClick={() => cargarMovimientos(movPagina + 1)}
                          disabled={movPagina >= movPage.totalPaginas}
                          className="text-xs text-gray-500 border border-gray-200 rounded px-3 py-1.5 hover:border-gray-400 disabled:opacity-40 transition-colors"
                        >
                          Siguiente →
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Modal ajuste */}
      {ajusteItem && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <div className="mb-4">
              <div className="font-medium text-gray-800">{ajusteItem.variante.producto.nombre}</div>
              <div className="text-sm text-gray-400">{ajusteItem.variante.sabor_tipo} · Stock actual: {ajusteItem.cantidad}</div>
            </div>
            <div className="flex flex-col gap-3">
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Cantidad (positiva o negativa)</label>
                <input
                  autoFocus
                  type="number"
                  value={ajusteCantidad}
                  onChange={(e) => setAjusteCantidad(e.target.value)}
                  placeholder="Ej: -3 o +5"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-primary"
                />
                {ajusteCantidad && !isNaN(parseInt(ajusteCantidad)) && (
                  <div className="text-xs text-gray-400 mt-1">
                    Resultado: <span className="font-medium text-gray-700">{ajusteItem.cantidad + parseInt(ajusteCantidad)}</span> unidades
                  </div>
                )}
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Motivo *</label>
                <input
                  type="text"
                  value={ajusteMotivo}
                  onChange={(e) => setAjusteMotivo(e.target.value)}
                  placeholder="Ej: rotura, vencimiento, conteo"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-primary"
                />
              </div>
            </div>
            {ajusteError && (
              <div className="mt-3 text-xs text-red-500 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                {ajusteError}
              </div>
            )}
            <div className="flex gap-3 mt-5">
              <button
                onClick={() => { setAjusteItem(null); setAjusteError(null); }}
                className="flex-1 text-sm text-gray-400 hover:text-gray-600 border border-gray-200 rounded-lg py-2.5 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={confirmarAjuste}
                disabled={ajustando}
                className="flex-1 bg-primary text-white text-sm py-2.5 rounded-lg hover:bg-primary-dark disabled:opacity-40 transition-colors"
              >
                {ajustando ? "Guardando..." : "Confirmar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
