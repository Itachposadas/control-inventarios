// src/components/usuarios/CambiarPasswordModal.jsx
// Administración y superusuario ponen una contraseña temporal a otra cuenta
// (administración, coordinación o área). Al entrar, la persona la cambia por una propia.
import { useState } from "react";
import { usuariosApi } from "../../api/usuarios";
import { Modal, Boton, Alerta, Field, OjoPassword, inputClass } from "../ui";
import ReglasPassword from "../ui/ReglasPassword";
import { errorPassword, LONGITUD_MAXIMA } from "../../config/password";

export default function CambiarPasswordModal({ usuario, onClose, onGuardado }) {
  const [password, setPassword] = useState("");
  const [ver, setVer] = useState(false);
  const [aviso, setAviso] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  if (!usuario) return null;

  const guardar = async (e) => {
    e.preventDefault();
    setError("");
    const falla = password ? errorPassword(password, usuario.username) : "Rellena este campo con la contraseña temporal";
    if (falla) return setAviso(falla);
    setGuardando(true);
    try {
      const actualizado = await usuariosApi.editar(usuario.id, { password });
      onGuardado?.(actualizado);
      onClose();
    } catch (err) {
      setError(err.message || "No se pudo cambiar la contraseña");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      titulo="Cambiar contraseña"
      subtitulo={`Cuenta: ${usuario.nombre_completo || usuario.username}`}
      onClose={onClose}
    >
      <form onSubmit={guardar} noValidate className="p-6 space-y-4">
        {error && <Alerta>{error}</Alerta>}
        <Field label="Contraseña temporal" required error={aviso}>
          <div className="relative">
            <input
              type={ver ? "text" : "password"}
              maxLength={LONGITUD_MAXIMA}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setAviso("");
              }}
              autoComplete="new-password"
              autoFocus
              placeholder="Ingresa la contraseña temporal"
              className={`${inputClass} pr-11`}
            />
            <button
              type="button"
              onClick={() => setVer((v) => !v)}
              aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5
                         text-slate-500 hover:text-institucional transition active:scale-[0.92]"
            >
              <OjoPassword abierto={ver} size={16} />
            </button>
          </div>
          <div className="mt-2 space-y-1.5">
            <ReglasPassword password={password} usuario={usuario.username} />
            <p className="text-xs text-slate-500">
              Entrégala a la persona: al entrar tendrá que cambiarla por una propia. Su contraseña anterior deja de funcionar.
            </p>
          </div>
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Boton variante="fantasma" onClick={onClose}>
            Cancelar
          </Boton>
          <Boton type="submit" disabled={guardando}>
            {guardando ? "Guardando..." : "Cambiar contraseña"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
