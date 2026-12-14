// src/components/ErrorBoundary.jsx
// Si una pantalla falla por un error inesperado, en lugar de dejar la página
// en blanco se muestra un aviso con opciones para recuperarse.
import { Component } from "react";
import { AlertTriangle, RotateCw, Home } from "lucide-react";
import { Boton } from "./ui";

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Queda en la consola del navegador (F12) para poder revisarlo
    console.error("Error en la pantalla:", error, info?.componentStack);
  }

  componentDidUpdate(prevProps) {
    // Al cambiar de pantalla se vuelve a intentar mostrarla
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="min-h-screen flex items-center justify-center bg-fondo p-4">
        <div className="animate-pop tarjeta shadow-sm p-8 max-w-md text-center">
          <div className="mx-auto w-14 h-14 rounded-full bg-amber-100 flex items-center justify-center">
            <AlertTriangle size={28} className="text-amber-900" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-800">Algo salió mal en esta pantalla</h2>
          <p className="mt-2 text-sm text-slate-500">
            Tu información guardada no se perdió. Recarga la página para continuar; si vuelve a pasar,
            avisa al administrador.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
            <Boton onClick={() => window.location.reload()} icono={<RotateCw size={15} />}>
              Recargar
            </Boton>
            <Boton variante="secundario" onClick={() => { window.location.href = "/"; }} icono={<Home size={15} />}>
              Ir al inicio
            </Boton>
          </div>
        </div>
      </div>
    );
  }
}
