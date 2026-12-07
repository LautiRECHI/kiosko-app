import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/client";
import Sidebar from "../../components/Sidebar";

interface VarianteResultado {
  id: string;
  sabor_tipo: string;
  precio: number;
  precioCosto: number;
  codigoBarras: string | null;
  producto: { nombre: string; categoria: string };
  stock: { cantidad: number } | null;
}

interface ItemPendiente {
  varianteId: string;
  nombre: string;
  sabor_tipo: string;
  stockActual: number;
  cantidad: number;
  costoUnitario?: number;
  precioActual: number;
  precioNuevo?: number;
}

interface ResultadoIngreso {
  varianteId: string;
  nombre: string;
  sabor_tipo: string;
  stockResultante: number;
  precioNuevo?: number;
}

export default function IngresoStock() {
  const navigate = useNavigate();
  const inputBusquedaRef = useRef<HTMLInputElement>(null);

  const [config, setConfig] = useState({ iva: 21, margen: 35 });
  const [busqueda, setBusqueda] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [resultados, setResultados] = useState<VarianteResultado[]>([]);
  const [seleccionada, setSeleccionada] = useState<VarianteResultado | null>(null);
  const [cantidad, setCantidad] = useState("1");
  const [costoUnitario, setCostoUnitario] = useState("");
  const [pendientes, setPendientes] = useState<ItemPendiente[]>([]);
  const [confirmando, setConfirmando] = useState(false);
  const [exito, setExito] = useState<ResultadoIngreso[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get("/config").then((res) => {
      setConfig({
        iva: res.data.iva_porcentaje ?? 21,
        margen: res.data.margen_porcentaje ?? 35,
      });
    }).catch(() => {});
  }, []);

  const calcularPrecioNuevo = (costo: number): number =>
    costo * (1 + config.iva / 100) * (1 + config.margen / 100);

  const buscar = async () => {
    if (!busqueda.trim()) return;
    setBuscando(true);
    setResultados([]);
    try {
      const res = await api.get(`/stock/buscar?q=${encodeURIComponent(busqueda.trim())}`);
      const data: VarianteResultado[] = res.data;
      if (data.length === 1) {
        const v = data[0];
        const idx = pendientes.findIndex((p) => p.varianteId === v.id);
        if (idx >= 0) {
          setPendientes((prev) => {
            const c = [...prev];
            c[idx] = { ...c[idx], cantidad: c[idx].cantidad + 1 };
            return c;
          });
          setBusqueda("");
          setTimeout(() => inputBusquedaRef.current?.focus(), 50);
        } else {
          seleccionar(v);
        }
      } else {
        setResultados(data);
      }
    } catch {
      setError("Error al buscar productos");
    } finally {
      setBuscando(false);
    }
  };

  const seleccionar = (v: VarianteResultado) => {
    setSeleccionada(v);
    setCantidad("1");
    setCostoUnitario("");
    setResultados([]);
    setBusqueda("");
  };

  const precioNuevoCalculado = (): number | undefined => {
    const costo = parseFloat(costoUnitario);
    if (!costoUnitario || isNaN(costo)) return undefined;
    if (!seleccionada) return undefined;
    if (Math.abs(costo - seleccionada.precioCosto) < 0.001) return undefined;
    return calcularPrecioNuevo(costo);
  };

  const agregar = () => {
    if (!seleccionada) return;
    const cant = parseInt(cantidad);
    if (!Number.isInteger(cant) || cant <= 0) {
      setError("La cantidad debe ser un entero mayor a 0");
      return;
    }
    setError(null);
    const pNuevo = precioNuevoCalculado();
    const item: ItemPendiente = {
      varianteId: seleccionada.id,
      nombre: seleccionada.producto.nombre,
      sabor_tipo: seleccionada.sabor_tipo,
      stockActual: seleccionada.stock?.cantidad ?? 0,
      cantidad: cant,
      costoUnitario: costoUnitario ? parseFloat(costoUnitario) : undefined,
      precioActual: seleccionada.precio,
      precioNuevo: pNuevo,
    };
    setPendientes((prev) => {
      const idx = prev.findIndex((p) => p.varianteId === item.varianteId);
      if (idx >= 0) {
        const copia = [...prev];
        copia[idx] = { ...copia[idx], cantidad: copia[idx].cantidad + item.cantidad, costoUnitario: item.costoUnitario, precioNuevo: item.precioNuevo };
        return copia;
      }
      return [...prev, item];
    });
    setSeleccionada(null);
    setTimeout(() => inputBusquedaRef.current?.focus(), 50);
  };

  const confirmar = async () => {
    if (pendientes.length === 0) return;
    setConfirmando(true);
    setError(null);
    try {
      const res = await api.post("/stock/ingreso", {
        items: pendientes.map((p) => ({
          varianteId: p.varianteId,
          cantidad: p.cantidad,
          ...(p.costoUnitario !== undefined ? { costoUnitario: p.costoUnitario } : {}),
        })),
      });
      setExito(res.data);
      setPendientes([]);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setError(e?.response?.data?.error ?? "Error al confirmar el ingreso");
    } finally {
      setConfirmando(false);
    }
  };

  if (exito) {
    return (
      <div className="min-h-screen bg-gray-50 flex">
        <Sidebar active="Ingreso" />
        <main className="flex-1 px-8 py-6 max-w-2xl">
          <h1 className="text-xl font-medium text-gray-800 mb-6">Ingreso confirmado</h1>
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden mb-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">Producto</th>
                  <th className="text-right px-5 py-3 text-xs text-gray-400 font-medium">Stock nuevo</th>
                  <th className="text-right px-5 py-3 text-xs text-gray-400 font-medium">Precio nuevo</th>
                </tr>
              </thead>
              <tbody>
                {exito.map((r) => (
                  <tr key={r.varianteId} className="border-b border-gray-50">
                    <td className="px-5 py-3 text-gray-700">{r.nombre} {r.sabor_tipo}</td>
                    <td className="px-5 py-3 text-right font-medium text-gray-800">{r.stockResultante}</td>
                    <td className="px-5 py-3 text-right text-gray-500">
                      {r.precioNuevo
                        ? `$${r.precioNuevo.toLocaleString("es-AR", { maximumFractionDigits: 2 })}`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex gap-3">
            <button onClick={() => setExito(null)} className="bg-primary text-white text-sm px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors">
              Nuevo ingreso
            </button>
            <button onClick={() => navigate("/admin/stock")} className="text-sm text-gray-400 hover:text-gray-600 px-4 py-2">
              Ver stock
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar active="Ingreso" />
      <main className="flex-1 px-8 py-6">
        <div className="mb-6">
          <h1 className="text-xl font-medium text-gray-800">Ingreso de mercadería</h1>
          <p className="text-sm text-gray-400 mt-1">Registrá lo que llega del proveedor</p>
        </div>

        <div className="grid grid-cols-2 gap-6 max-w-5xl">
          {/* Panel izquierdo: búsqueda y detalle */}
          <div>
            {!seleccionada ? (
              <div className="bg-white border border-gray-100 rounded-xl p-5">
                <div className="text-xs text-gray-400 mb-3 uppercase tracking-wider">Buscar producto</div>
                {/* Campo listo para pistola de código de barras: autoFocus, busca al presionar Enter */}
                <div className="flex gap-2">
                  <input
                    ref={inputBusquedaRef}
                    autoFocus
                    type="text"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && buscar()}
                    placeholder="Nombre, variante o código de barras..."
                    className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-primary"
                  />
                  <button
                    onClick={buscar}
                    disabled={buscando}
                    className="bg-primary text-white text-sm px-4 py-2 rounded-lg hover:bg-primary-dark disabled:opacity-40 transition-colors"
                  >
                    {buscando ? "..." : "Buscar"}
                  </button>
                </div>
                {resultados.length > 0 && (
                  <div className="mt-3 border border-gray-100 rounded-xl overflow-hidden">
                    {resultados.map((v) => (
                      <button
                        key={v.id}
                        onClick={() => seleccionar(v)}
                        className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0 text-left"
                      >
                        <div>
                          <div className="text-sm font-medium text-gray-700">{v.producto.nombre}</div>
                          <div className="text-xs text-gray-400">{v.sabor_tipo} · {v.producto.categoria}</div>
                        </div>
                        <div className="text-right ml-4">
                          <div className="text-xs text-gray-400">Stock</div>
                          <div className={`text-sm font-medium ${(v.stock?.cantidad ?? 0) === 0 ? "text-red-500" : "text-gray-800"}`}>
                            {v.stock?.cantidad ?? 0}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                {resultados.length === 0 && busqueda && !buscando && (
                  <p className="mt-3 text-xs text-gray-400">Presioná Enter o Buscar para buscar</p>
                )}
              </div>
            ) : (
              <div className="bg-white border border-gray-100 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="font-medium text-gray-800">{seleccionada.producto.nombre}</div>
                    <div className="text-sm text-gray-400">{seleccionada.sabor_tipo}</div>
                  </div>
                  <button onClick={() => setSeleccionada(null)} className="text-xs text-gray-400 hover:text-gray-600">
                    Cambiar
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="bg-gray-50 rounded-lg px-3 py-2 text-center">
                    <div className="text-xs text-gray-400">Stock actual</div>
                    <div className="text-lg font-medium text-gray-800">{seleccionada.stock?.cantidad ?? 0}</div>
                  </div>
                  <div className="bg-gray-50 rounded-lg px-3 py-2 text-center">
                    <div className="text-xs text-gray-400">Costo actual</div>
                    <div className="text-lg font-medium text-gray-800">
                      ${seleccionada.precioCosto.toLocaleString("es-AR", { maximumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">Cantidad a ingresar *</label>
                    <input
                      autoFocus
                      type="number"
                      min="1"
                      value={cantidad}
                      onChange={(e) => setCantidad(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && agregar()}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">
                      Costo unitario nuevo <span className="text-gray-300">(opcional)</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={costoUnitario}
                      onChange={(e) => setCostoUnitario(e.target.value)}
                      placeholder={`Actual: $${seleccionada.precioCosto}`}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                {precioNuevoCalculado() !== undefined && (
                  <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5 text-sm">
                    <div className="text-amber-700 font-medium">Precio de venta nuevo</div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-gray-400 line-through text-xs">
                        ${seleccionada.precio.toLocaleString("es-AR", { maximumFractionDigits: 2 })}
                      </span>
                      <span className="text-amber-800 font-medium">
                        ${precioNuevoCalculado()!.toLocaleString("es-AR", { maximumFractionDigits: 2 })}
                      </span>
                      <span className="text-xs text-gray-400">(IVA {config.iva}% + margen {config.margen}%)</span>
                    </div>
                  </div>
                )}

                <button
                  onClick={agregar}
                  className="w-full mt-4 bg-primary text-white text-sm py-2.5 rounded-lg hover:bg-primary-dark transition-colors"
                >
                  Agregar a la lista
                </button>
              </div>
            )}
          </div>

          {/* Panel derecho: lista pendiente */}
          <div>
            <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <span className="text-xs text-gray-400 uppercase tracking-wider">Lista de ingreso</span>
                <span className="text-xs text-gray-400">{pendientes.length} {pendientes.length === 1 ? "item" : "items"}</span>
              </div>
              {pendientes.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-gray-400">
                  Buscá y agregá productos
                </div>
              ) : (
                <>
                  <div className="divide-y divide-gray-50">
                    {pendientes.map((item) => (
                      <div key={item.varianteId} className="px-5 py-3 flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-700 truncate">{item.nombre} {item.sabor_tipo}</div>
                          <div className="text-xs text-gray-400 mt-0.5">
                            Stock: {item.stockActual} → <span className="text-green-600 font-medium">{item.stockActual + item.cantidad}</span>
                          </div>
                          {item.precioNuevo && (
                            <div className="text-xs text-amber-600 mt-0.5">
                              Precio: ${item.precioActual.toLocaleString("es-AR", { maximumFractionDigits: 0 })} → ${item.precioNuevo.toLocaleString("es-AR", { maximumFractionDigits: 0 })}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-3 ml-3">
                          <span className="text-sm font-medium text-gray-800">+{item.cantidad}</span>
                          <button
                            onClick={() => setPendientes((prev) => prev.filter((p) => p.varianteId !== item.varianteId))}
                            className="text-gray-300 hover:text-red-400 transition-colors text-xs"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="px-5 py-4 border-t border-gray-100">
                    {error && (
                      <div className="mb-3 text-xs text-red-500 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                        {error}
                      </div>
                    )}
                    <button
                      onClick={confirmar}
                      disabled={confirmando}
                      className="w-full bg-primary text-white text-sm py-2.5 rounded-lg hover:bg-primary-dark disabled:opacity-40 transition-colors"
                    >
                      {confirmando ? "Guardando..." : "Confirmar ingreso"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {error && !seleccionada && pendientes.length === 0 && (
          <div className="mt-4 max-w-5xl text-xs text-red-500 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
            {error}
          </div>
        )}
      </main>
    </div>
  );
}
