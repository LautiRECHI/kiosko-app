import { Navigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";

type Rol = "superadmin" | "admin" | "empleado";

interface Props {
  children: React.ReactNode;
  roles?: Rol[];
}

const defaultRoute: Record<Rol, string> = {
  superadmin: "/superadmin",
  admin: "/admin",
  empleado: "/",
};

export default function ProtectedRoute({ children, roles }: Props) {
  const usuario = useAuthStore((s) => s.usuario);

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(usuario.rol)) {
    return <Navigate to={defaultRoute[usuario.rol] ?? "/login"} replace />;
  }

  return <>{children}</>;
}
