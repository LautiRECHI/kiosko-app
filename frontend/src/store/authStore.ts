import { create } from "zustand";

export interface UsuarioAuth {
  token: string;
  id: string;
  nombre: string;
  email: string | null;
  usuario: string | null;
  rol: "superadmin" | "admin" | "empleado";
  tenantId: string | null;
}

interface AuthStore {
  usuario: UsuarioAuth | null;
  login: (usuario: UsuarioAuth) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  usuario: null,
  login: (usuario) => {
    localStorage.setItem("auth", JSON.stringify(usuario));
    set({ usuario });
  },
  logout: () => {
    localStorage.removeItem("auth");
    set({ usuario: null });
  },
}));

const stored = localStorage.getItem("auth");
if (stored) {
  try {
    const data = JSON.parse(stored);
    if (data?.token && data?.id && ["superadmin", "admin", "empleado"].includes(data?.rol)) {
      useAuthStore.setState({ usuario: data });
    } else {
      localStorage.removeItem("auth");
    }
  } catch {
    localStorage.removeItem("auth");
  }
}
