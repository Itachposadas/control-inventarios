// src/components/ui/Modal.jsx
// Ventana emergente: fondo oscuro, caja blanca y (si hay título) encabezado
// con botón para cerrar.
//   <Modal titulo="Nuevo préstamo" subtitulo="..." onClose={cerrar} ancho="max-w-3xl">
//     ...contenido...
//   </Modal>
// completaEnCelular: en celular ocupa toda la pantalla (para formularios largos,
// así el botón de guardar no queda fuera de vista); desde sm vuelve a ser caja.
import { X } from "lucide-react";

export default function Modal({
  titulo,
  subtitulo,
  onClose,
  ancho = "max-w-lg",
  cerrarAlTocarFondo = false,
  completaEnCelular = false,
  className = "",
  children,
}) {
  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 animate-fade-in ${completaEnCelular ? "sm:p-4" : "p-4"}`}
      // El fondo se oscurece mientras la caja crece desde el centro (las ventanas no se anclan a un botón)
      onClick={cerrarAlTocarFondo ? onClose : undefined}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof titulo === "string" ? titulo : undefined}
        onClick={(e) => e.stopPropagation()}
        className={`animate-modal bg-white shadow-xl w-full ${ancho} overflow-y-auto ${className} ${
          completaEnCelular ? "h-dvh sm:h-auto sm:max-h-[90vh] sm:rounded-2xl" : "rounded-2xl max-h-[90vh]"
        }`}
      >
        {titulo && (
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 sticky top-0 bg-white z-10">
            <div className="min-w-0">
              <h3 className="text-lg font-semibold text-slate-800">{titulo}</h3>
              {subtitulo && <p className="text-xs text-slate-500 mt-0.5">{subtitulo}</p>}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 shrink-0"
              >
                <X size={18} />
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
