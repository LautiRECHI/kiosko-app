import { useEffect, useState } from "react";
import api from "../../api/client";
import Sidebar from "../../components/Sidebar";

interface Empleado {
  id: string;
  nombre: string;
  usuario: string;
  activo: boolean;
  createdAt: string;
}

export default function Empleados() {
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [cargando, setCargando] = useState(true);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editando, setEditando] = useState<Empleado | null>(null);
  const [nombre, setNombre] = useState("");
  const [usuario, setUsuario] = useState("");
  const [pin, setPin] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const cargar = () => {
    api.get("/empleados")
      .then((res) => setEmpleados(res.data))
      .catch(() => setEmpleados([]))
      .finally(() => setCargando(false));
  };

  useEffect(() => { cargar(); }, []);

  const abrirNuevo = () => {
    setEditando(null);
    setNombre(""); setUsuario(""); setPin("");
    setError("");
    setMostrarForm(true);
  };

  const abrirEditar = (e: Empleado) => {
    setEditando(e);
    setNombre(e.nombre); setUsuario(e.usuario); setPin("");
    setError("");
    setMostrarForm(true);
  };

  const cerrar = () => {
    setMostrarForm(false);
    setEditando(null);
    setNombre(""); setUsuario(""); setPin(""); setError("");
  };

  const guardar = async () => {
    if (!nombre.trim()) return;
    if (!editando && (!usuario.trim() || !pin.trim())) return;
    setGuardando(true);
    setError("");
    try {
      if (editando) {
        const body: Record<string, string> = { nombre };
        if (pin.trim()) body.pin = pin;
        await api.put(`/empleados/${editando.id}`, body);
      } else {
        await api.post("/empleados", { nombre, usuario, pin });
      }
      cerrar();
      cargar();
    } catch (err: any) {
      setError(err.response?.data?.error || "Error al guardar");
    } finally {
      setGuardando(false);
    }
  };

  const toggleActivo = async (id: string) => {
    try {
      await api.put(`/empleados/${id}/toggle`, {});
      cargar();
    } catch {
      alert("Error al actualizar empleado");
    }
  };

  const resetPin = async (id: string, nombreEmp: string) => {
    const nuevoPin = prompt(`Nuevo PIN para ${nombreEmp} (4-6 dígitos):`);
    if (!nuevoPin) return;
    try {
      await api.put(`/empleados/${id}/reset-pin`, { pin: nuevoPin });
      alert("PIN actualizado");
    } catch (err: any) {
      alert(err.response?.data?.error || "Error al resetear PIN");
    }
  };

  const activos = empleados.filter((e) => e.activo).length;

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar active="Empleados" />
      <main className="flex-1 px-8 py-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-medium text-gray-800">Empleados</h1>
            <p className="text-sm text-gray-400 mt-1">Gestión de usuarios del kiosco</p>
          </div>
          <button
            onClick={abrirNuevo}
            className="bg-primary text-white text-sm px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors"
          >
            + Nuevo empleado
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white border border-gray-100 rounded-xl p-5">
            <div className="text-xs text-gray-400 mb-2">Total empleados</div>
            <div className="text-2xl font-medium text-gray-800">{empleados.length}</div>
          </div>
          <div className="bg-white border border-gray-100 rounded-xl p-5">
            <div className="text-xs text-gray-400 mb-2">Activos</div>
            <div className="text-2xl font-medium text-green-600">{activos}</div>
          </div>
        </div>

        {mostrarForm && (
          <div className="bg-white border border-gray-100 rounded-xl p-5 mb-6">
            <div className="text-sm font-medium text-gray-700 mb-4">
              {editando ? `Editando: ${editando.nombre}` : "Nuevo empleado"}
            </div>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <div className="text-xs text-gray-400 mb-1">Nombre</div>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Nombre completo"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-primary"
                />
              </div>
              {!editando && (
                <div>
                  <div className="text-xs text-gray-400 mb-1">Usuario (único en el sistema)</div>
                  <input
                    type="text"
                    value={usuario}
                    onChange={(e) => setUsuario(e.target.value)}
                    placeholder="Ej: empleado1"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-primary"
                  />
                </div>
              )}
              <div>
                <div className="text-xs text-gray-400 mb-1">
                  {editando ? "Nuevo PIN (dejar vacío para no cambiar)" : "PIN (4-6 dígitos)"}
                </div>
                <input
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="••••"
                  maxLength={6}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-primary"
                />
              </div>
            </div>
            {error && (
              <div className="bg-red-50 border border-red-100 rounded-lg px-3 py-2 text-sm text-red-600 mb-4">
                {error}
              </div>
            )}
            <div className="flex gap-3">
              <button
                onClick={guardar}
                disabled={guardando}
                className="bg-primary text-white text-sm px-4 py-2 rounded-lg hover:bg-primary-dark disabled:opacity-40 transition-colors"
              >
                {guardando ? "Guardando..." : editando ? "Guardar cambios" : "Crear empleado"}
              </button>
              <button onClick={cerrar} className="text-sm text-gray-400 hover:text-gray-600">Cancelar</button>
            </div>
          </div>
        )}

        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          {cargando ? (
            <div className="px-5 py-8 text-center text-sm text-gray-400">Cargando...</div>
          ) : empleados.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-gray-400">No hay empleados registrados</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">Nombre</th>
                  <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">Usuario</th>
                  <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">Alta</th>
                  <th className="text-center px-5 py-3 text-xs text-gray-400 font-medium">Estado</th>
                  <th className="text-center px-5 py-3 text-xs text-gray-400 font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {empleados.map((emp) => (
                  <tr key={emp.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-5 py-3 font-medium text-gray-700">{emp.nombre}</td>
                    <td className="px-5 py-3 text-gray-500 font-mono text-xs">{emp.usuario}</td>
                    <td className="px-5 py-3 text-gray-400 text-xs">
                      {new Date(emp.createdAt).toLocaleDateString("es-AR")}
                    </td>
                    <td className="px-5 py-3 text-center">
                      <button
                        onClick={() => toggleActivo(emp.id)}
                        className={`text-xs px-3 py-1 rounded-md transition-colors ${
                          emp.activo
                            ? "bg-green-50 text-green-600 hover:bg-red-50 hover:text-red-500"
                            : "bg-red-50 text-red-500 hover:bg-green-50 hover:text-green-600"
                        }`}
                      >
                        {emp.activo ? "Activo" : "Inactivo"}
                      </button>
                    </td>
                    <td className="px-5 py-3 text-center">
                      <div className="flex gap-3 justify-center">
                        <button onClick={() => abrirEditar(emp)} className="text-xs text-primary hover:underline">
                          Editar
                        </button>
                        <button onClick={() => resetPin(emp.id, emp.nombre)} className="text-xs text-gray-400 hover:text-gray-600 hover:underline">
                          Reset PIN
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
