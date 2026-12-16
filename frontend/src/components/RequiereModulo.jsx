// src/components/RequiereModulo.jsx
// Pantalla de un módulo que el superusuario puede apagar: si está apagado,
// regresa a la pantalla de inicio del rol en lugar de mostrarla.
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useModulos } from "../utils/modulos";

export default function RequiereModulo({ clave, children }) {
  const { homePath } = useAuth();
  const modulos = useModulos();
  if (modulos[clave] === false) return <Navigate to={homePath || "/"} replace />;
  return children;
}
