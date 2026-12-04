import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { useCartStore } from "../store/cartStore";

export default function KioscoTopBar() {
  const navigate = useNavigate();
  const usuario = useAuthStore((s) => s.usuario);
  const logout = useAuthStore((s) => s.logout);
  const limpiar = useCartStore((s) => s.limpiar);

  const handleLogout = () => {
    limpiar();
    logout();
    navigate("/login");
  };

  return (
    <div className="bg-black/40 border-b border-white/5 px-5 flex items-center justify-between" style={{ minHeight: "44px" }}>
      <span className="text-xs text-white/35 font-medium">{usuario?.nombre}</span>
      <button
        onClick={handleLogout}
        className="text-xs text-white/30 hover:text-white/60 transition-colors py-3 px-3 -mr-3"
        style={{ minWidth: "80px", textAlign: "right" }}
      >
        Cerrar sesión
      </button>
    </div>
  );
}
