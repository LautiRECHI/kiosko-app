import { useEffect, useState } from "react";
import api from "../../api/client";
import Sidebar from "../../components/Sidebar";

interface VentaItem {
  cantidad: number;
  precioUnitario: number;
  variante: {
    sabor_tipo: string;
    producto: { nombre: string };
  };
}

interface Pago {
  metodo: string;
  monto: number;
}

interface Venta {
  id: string;
  total: number;
  estado: string;
  createdAt: string;
  items: VentaItem[];
  pagos: Pago[];
  usuario: { nombre: string; usuario: string | null } | null;
}

interface Resumen {
  cantidadVentas: number;
  totalMonto: number;
  porMetodo: Record<string, number>;
}

interface Empleado {
  id: string;
  nombre: string;
  activo: boolean;
}

const metodoPagoLabel: Record<string, string> = {
  efectivo: "Efectivo",
  mercadopago_qr: "MP — QR",
  mercadopago_transferencia: "MP — Transferencia",
  mercadopago_tarjeta: "MP — Tarjeta",
  cuenta_corriente: "Cuenta corriente",
};

const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });

export default function Ventas() {
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [resumen, setResumen] = useState<Resumen>({ cantidadVentas: 0, totalMonto: 0, porMetodo: {} });
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [cargando, setCargando] = useState(false);
  const [ventaAbierta, setVentaAbierta] = useState<string | null>(null);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [empleadoId, setEmpleadoId] = useState("");
  const [desde, setDesde] = useState(hoy);
  const [hasta, setHasta] = useState(hoy);

  useEffect(() => {
    api.get("/empleados").then((res) => setEmpleados(res.data)).catch(() => {});
  }, []);

  const cargar = (paginaArg = 1) => {
    setCargando(true);
    setVentaAbierta(null);
    const params = new URLSearchParams({ pagina: String(paginaArg) });
    if (empleadoId) params.set("empleadoId", empleadoId);
    if (desde) params.set("desde", desde);
    if (hasta) params.set("hasta", hasta);
    api
      .get(`/sales?${params}`)
      .then((res) => {
        setVentas(res.data.ventas);
        setResumen(res.data.resumen);
        setPagina(res.data.pagina);
        setTotalPaginas(res.data.totalPaginas);
      })
      .catch(() => setVentas([]))
      .finally(() => setCargando(false));
  };

  useEffect(() => { cargar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const ticketPromedio =
    resumen.cantidadVentas > 0 ? resumen.totalMonto / resumen.cantidadVentas : 0;

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar active="Ventas" />
      <main className="flex-1 px-8 py-6">
        <div className="mb-6">
          <h1 className="text-xl font-medium text-gray-800">Ventas</h1>
          <p className="text-sm text-gray-400 mt-1">Resumen y detalle de ventas por período</p>
        </div>

        {/* Filtros */}
        <div className="bg-white border border-gray-100 rounded-xl px-5 py-4 mb-6 flex items-end gap-4 flex-wrap">
          <div>
            <label className="text-xs text-gray-400 block mb-1">Empleado</label>
            <select
              value={empleadoId}
              onChange={(e) => setEmpleadoId(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-primary"
            >
              <option value="">Todos</option>
              {empleados.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nombre}{!e.activo ? " (inactivo)" : ""}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Desde</label>
            <input
              type="date"
              value={desde}
              onChange={(e) => setDesde(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Hasta</label>
            <input
              type="date"
              value={hasta}
              onChange={(e) => setHasta(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-primary"
            />
          </div>
          <button
            onClick={() => cargar(1)}
            disabled={cargando}
            className="bg-primary text-white text-sm px-4 py-2 rounded-lg hover:bg-primary-dark disabled:opacity-40 transition-colors"
          >
            {cargando ? "Cargando..." : "Aplicar"}
          </button>
        </div>

        {/* Resumen */}
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="bg-white border border-gray-100 rounded-xl p-5">
            <div className="text-xs text-gray-400 mb-2">Ventas</div>
            <div className="text-2xl font-medium text-gray-800">{resumen.cantidadVentas}</div>
          </div>
          <div className="bg-white border border-gray-100 rounded-xl p-5">
            <div className="text-xs text-gray-400 mb-2">Total del período</div>
            <div className="text-2xl font-medium text-gray-800">
              ${resumen.totalMonto.toLocaleString("es-AR", { maximumFractionDigits: 0 })}
            </div>
          </div>
          <div className="bg-white border border-gray-100 rounded-xl p-5">
            <div className="text-xs text-gray-400 mb-2">Ticket promedio</div>
            <div className="text-2xl font-medium text-gray-800">
              {resumen.cantidadVentas > 0
                ? `$${ticketPromedio.toLocaleString("es-AR", { maximumFractionDigits: 0 })}`
                : "—"}
            </div>
          </div>
        </div>

        {/* Desglose por método */}
        {Object.keys(resumen.porMetodo).length > 0 && (
          <div className="flex gap-3 flex-wrap mb-6">
            {Object.entries(resumen.porMetodo).map(([metodo, monto]) => (
              <div key={metodo} className="bg-white border border-gray-100 rounded-lg px-4 py-2 text-sm flex items-center gap-2">
                <span className="text-gray-400">{metodoPagoLabel[metodo] ?? metodo}</span>
                <span className="font-medium text-gray-800">
                  ${monto.toLocaleString("es-AR", { maximumFractionDigits: 0 })}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Tabla */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <div className="text-sm font-medium text-gray-700">Detalle de ventas</div>
          </div>
          {cargando ? (
            <div className="px-5 py-8 text-center text-sm text-gray-400">Cargando...</div>
          ) : ventas.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-gray-400">No hay ventas en el período seleccionado</div>
          ) : (
            <>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">Fecha / Hora</th>
                    <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">Empleado</th>
                    <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">Productos</th>
                    <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">Pago</th>
                    <th className="text-right px-5 py-3 text-xs text-gray-400 font-medium">Total</th>
                    <th className="text-center px-5 py-3 text-xs text-gray-400 font-medium">Detalle</th>
                  </tr>
                </thead>
                <tbody>
                  {ventas.map((venta) => (
                    <>
                      <tr key={venta.id} className="border-b border-gray-50 hover:bg-gray-50">
                        <td className="px-5 py-3 text-gray-500">
                          {new Date(venta.createdAt).toLocaleString("es-AR", {
                            timeZone: "America/Argentina/Buenos_Aires",
                            day: "2-digit",
                            month: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="px-5 py-3 text-gray-600">
                          {venta.usuario?.nombre ?? <span className="text-gray-300">—</span>}
                        </td>
                        <td className="px-5 py-3 text-gray-700">
                          {venta.items.map((i) => `${i.variante.producto.nombre} x${i.cantidad}`).join(", ")}
                        </td>
                        <td className="px-5 py-3">
                          <span className="bg-blue-50 text-primary text-xs px-2 py-1 rounded-md">
                            {metodoPagoLabel[venta.pagos[0]?.metodo] || venta.pagos[0]?.metodo}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right font-medium text-gray-800">
                          ${venta.total.toLocaleString("es-AR", { maximumFractionDigits: 0 })}
                        </td>
                        <td className="px-5 py-3 text-center">
                          <button
                            onClick={() => setVentaAbierta(ventaAbierta === venta.id ? null : venta.id)}
                            className="text-primary text-xs hover:underline"
                          >
                            {ventaAbierta === venta.id ? "Cerrar" : "Ver"}
                          </button>
                        </td>
                      </tr>
                      {ventaAbierta === venta.id && (
                        <tr key={`${venta.id}-detalle`} className="bg-blue-50">
                          <td colSpan={6} className="px-5 py-3">
                            <div className="flex flex-col gap-1">
                              {venta.items.map((item, i) => (
                                <div key={i} className="flex justify-between text-xs text-gray-600">
                                  <span>{item.variante.producto.nombre} — {item.variante.sabor_tipo} x{item.cantidad}</span>
                                  <span>${(item.precioUnitario * item.cantidad).toLocaleString("es-AR", { maximumFractionDigits: 0 })}</span>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>

              {totalPaginas > 1 && (
                <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100">
                  <button
                    disabled={pagina <= 1}
                    onClick={() => cargar(pagina - 1)}
                    className="text-sm text-primary hover:underline disabled:text-gray-300 disabled:no-underline"
                  >
                    ← Anterior
                  </button>
                  <span className="text-xs text-gray-400">Página {pagina} de {totalPaginas}</span>
                  <button
                    disabled={pagina >= totalPaginas}
                    onClick={() => cargar(pagina + 1)}
                    className="text-sm text-primary hover:underline disabled:text-gray-300 disabled:no-underline"
                  >
                    Siguiente →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
