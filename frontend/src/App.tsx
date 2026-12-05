import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Superadmin from "./pages/Superadmin";
import Catalogo from "./pages/kiosco/Catalogo";
import Carrito from "./pages/kiosco/Carrito";
import Checkout from "./pages/kiosco/Checkout";
import Dashboard from "./pages/admin/Dashboard";
import Productos from "./pages/admin/Productos";
import Importar from "./pages/admin/Importar";
import Ventas from "./pages/admin/Ventas";
import Clientes from "./pages/admin/Clientes";
import Stock from "./pages/admin/Stock";
import IngresoStock from "./pages/admin/IngresoStock";
import Configuracion from "./pages/admin/Configuracion";
import Empleados from "./pages/admin/Empleados";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/superadmin" element={
          <ProtectedRoute roles={["superadmin"]}><Superadmin /></ProtectedRoute>
        } />

        <Route path="/" element={
          <ProtectedRoute roles={["empleado"]}><Catalogo /></ProtectedRoute>
        } />
        <Route path="/carrito" element={
          <ProtectedRoute roles={["empleado"]}><Carrito /></ProtectedRoute>
        } />
        <Route path="/checkout" element={
          <ProtectedRoute roles={["empleado"]}><Checkout /></ProtectedRoute>
        } />

        <Route path="/admin" element={
          <ProtectedRoute roles={["admin"]}><Dashboard /></ProtectedRoute>
        } />
        <Route path="/admin/productos" element={
          <ProtectedRoute roles={["admin"]}><Productos /></ProtectedRoute>
        } />
        <Route path="/admin/importar" element={
          <ProtectedRoute roles={["admin"]}><Importar /></ProtectedRoute>
        } />
        <Route path="/admin/ventas" element={
          <ProtectedRoute roles={["admin"]}><Ventas /></ProtectedRoute>
        } />
        <Route path="/admin/clientes" element={
          <ProtectedRoute roles={["admin"]}><Clientes /></ProtectedRoute>
        } />
        <Route path="/admin/stock" element={
          <ProtectedRoute roles={["admin"]}><Stock /></ProtectedRoute>
        } />
        <Route path="/admin/ingreso" element={
          <ProtectedRoute roles={["admin"]}><IngresoStock /></ProtectedRoute>
        } />
        <Route path="/admin/config" element={
          <ProtectedRoute roles={["admin"]}><Configuracion /></ProtectedRoute>
        } />
        <Route path="/admin/empleados" element={
          <ProtectedRoute roles={["admin"]}><Empleados /></ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
