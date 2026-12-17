// src/components/usuarios/RestablecerPasswordsModal.jsx
// Solo superusuario: pone contraseñas temporales a varias cuentas a la vez
// (administración, coordinación y/o áreas) y descarga el PDF para entregarlas.
// Las contraseñas solo existen en esta ventana y en el PDF.
import { useState } from "react";
import { AlertTriangle, CheckCircle2, Download, Loader2 } from "lucide-react";
import { usuariosApi } from "../../api/usuarios";
import { Modal, Boton, Alerta, Field, OjoPassword, inputClass } from "../ui";
import ReglasPassword from "../ui/ReglasPassword";
import { errorPassword, LONGITUD_MAXIMA } from "../../config/password";
import { descargarCuentasPdf } from "../../utils/cuentasPdf";

const GRUPOS = [
  { value: "area", label: "Áreas" },
  { value: "admin", label: "Administración" },
  { value: "mecanico", label: "Coordinación" },
];

export default function RestablecerPasswordsModal({ onClose, onHecho }) {
  const [roles, setRoles] = useState(["area", "admin", "mecanico"]);
  const [modo, setModo] = useState("distinta");
  const [password, setPassword] = useState("");
  const [ver, setVer] = useState(false);
  const [aviso, setAviso] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null); // cuentas con su contraseña
  const [descargando, setDescargando] = useState(false);

  const alternar = (r) => {
    setRoles((rs) => (rs.includes(r) ? rs.filter((x) => x !== r) : [...rs, r]));
    setAviso("");
  };

  const descargar = async (cuentas = resultado) => {
    setDescargando(true);
    try {
      await descargarCuentasPdf(cuentas, { misma: modo === "misma" });
    } catch {
      setError("No se pudo generar el PDF. Pulsa “Descargar PDF” otra vez.");
    } finally {
      setDescargando(false);
    }
  };

  const restablecer = async (e) => {
    e.preventDefault();
    setError("");
    if (!roles.length) return setAviso("Elige al menos un grupo de cuentas");
    if (modo === "misma") {
      const falla = password ? errorPassword(password) : "Rellena este campo con la contraseña temporal";
      if (falla) return setAviso(falla);
    }
    setEnviando(true);
    try {
      const { cuentas } = await usuariosApi.restablecerContrasenas({
        roles,
        modo,
        ...(modo === "misma" ? { password } : {}),
      });
      setResultado(cuentas);
      onHecho?.();
      await descargar(cuentas);
    } catch (err) {
      setError(err.message || "No se pudieron restablecer las contraseñas");
    } finally {
      setEnviando(false);
    }
  };

  const cerrar = onClose;

  if (resultado) {
    return (
      <Modal titulo="Contraseñas restablecidas" onClose={cerrar}>
        <div className="p-6 space-y-4">
          <Alerta tipo="exito" icono={<CheckCircle2 size={16} />}>
            Se cambió la contraseña de <strong>{resultado.length}</strong>{" "}
            {resultado.length === 1 ? "cuenta" : "cuentas"}. El PDF se descargó con todas.
          </Alerta>
          {error && <Alerta>{error}</Alerta>}
          <p className="text-sm text-slate-600">
            Este PDF es la <strong>única copia</strong> de las contraseñas: el sistema no las guarda ni las puede
            volver a mostrar. Guárdalo en un lugar seguro y entrega a cada área solo su renglón.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Boton
              variante="secundario"
              icono={descargando ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
              disabled={descargando}
              onClick={() => descargar()}
            >
              Descargar PDF otra vez
            </Boton>
            <Boton onClick={cerrar}>Terminar</Boton>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      titulo="Restablecer contraseñas"
      subtitulo="Pone una contraseña temporal a varias cuentas y genera el PDF para entregarlas"
      onClose={onClose}
    >
      <form onSubmit={restablecer} noValidate className="p-6 space-y-5">
        {error && <Alerta>{error}</Alerta>}

        <fieldset>
          <legend className="block text-sm font-medium text-slate-700 mb-2">
            Cuentas <span className="text-red-600">*</span>
          </legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {GRUPOS.map((g) => (
              <label key={g.value} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={roles.includes(g.value)}
                  onChange={() => alternar(g.value)}
                  className="accent-institucional"
                />
                {g.label}
              </label>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Solo cuentas activas. No cambia la tuya ni la de otros superusuarios.
          </p>
        </fieldset>

        <fieldset>
          <legend className="block text-sm font-medium text-slate-700 mb-2">Contraseñas</legend>
          <div className="space-y-2">
            <label className="flex items-start gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="radio"
                name="modo"
                checked={modo === "distinta"}
                onChange={() => { setModo("distinta"); setAviso(""); }}
                className="mt-0.5 accent-institucional"
              />
              <span>
                <span className="font-medium">Una distinta para cada cuenta</span> (recomendado)
                <span className="block text-xs text-slate-500">
                  El sistema las genera, por ejemplo <span className="font-mono">kqmt-4829</span>. Ninguna área puede
                  entrar a la cuenta de otra.
                </span>
              </span>
            </label>
            <label className="flex items-start gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="radio"
                name="modo"
                checked={modo === "misma"}
                onChange={() => { setModo("misma"); setAviso(""); }}
                className="mt-0.5 accent-institucional"
              />
              <span>
                <span className="font-medium">La misma para todas</span>
                <span className="block text-xs text-slate-500">
                  Más fácil de entregar, pero quien la conozca podría entrar a otra cuenta hasta que la cambien.
                </span>
              </span>
            </label>
          </div>
        </fieldset>

        {modo === "misma" && (
          <Field label="Contraseña temporal para todas" required error={aviso}>
            <div className="relative">
              <input
                type={ver ? "text" : "password"}
                maxLength={LONGITUD_MAXIMA}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setAviso(""); }}
                autoComplete="new-password"
                placeholder="Ingresa la contraseña temporal"
                className={`${inputClass} pr-11`}
              />
              <button
                type="button"
                onClick={() => setVer((v) => !v)}
                aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-institucional transition"
              >
                <OjoPassword abierto={ver} size={16} />
              </button>
            </div>
            <div className="mt-2">
              <ReglasPassword password={password} />
            </div>
          </Field>
        )}
        {modo !== "misma" && aviso && <p className="text-sm text-red-700">{aviso}</p>}

        <Alerta tipo="aviso" icono={<AlertTriangle size={16} />}>
          Las contraseñas actuales dejarán de funcionar y se cerrarán las sesiones abiertas de esas cuentas. Al
          entrar, cada quien tendrá que poner una propia.
        </Alerta>

        <div className="flex justify-end gap-2">
          <Boton variante="fantasma" onClick={onClose}>
            Cancelar
          </Boton>
          <Boton type="submit" disabled={enviando}>
            {enviando ? "Restableciendo..." : "Restablecer y descargar PDF"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
