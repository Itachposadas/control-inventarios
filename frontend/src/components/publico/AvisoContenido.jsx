// src/components/publico/AvisoContenido.jsx
// Dibuja el aviso de privacidad con el texto y el estilo que eligió el
// superusuario. Lo usan la página pública y la vista previa del editor.
// Texto: párrafos separados por un renglón en blanco; renglones que empiezan
// con "- " forman una lista; {ayuntamiento}, {coordinacion}, {nombre_sistema}
// se cambian por los textos institucionales y [ ... ] se resalta como pendiente.
import { cssFuente } from "../../config/aviso";

// Cambia los marcadores por los textos y resalta los datos pendientes
function Linea({ texto, tx }) {
  const conTextos = texto.replace(/\{(\w+)\}/g, (m, k) => (k in tx ? tx[k] : m));
  return conTextos.split(/(\[[^\]]+\])/).map((parte, i) =>
    /^\[[^\]]+\]$/.test(parte) ? (
      <mark key={i} className="bg-amber-100 text-amber-900 rounded px-1">
        {parte}
      </mark>
    ) : (
      parte
    )
  );
}

// Agrupa los renglones de un bloque en párrafos y listas
function Bloque({ texto, tx }) {
  const grupos = [];
  texto.split("\n").forEach((r) => {
    const esLista = /^[-•]\s+/.test(r);
    const ultimo = grupos[grupos.length - 1];
    const contenido = esLista ? r.replace(/^[-•]\s+/, "") : r;
    if (ultimo && ultimo.lista === esLista) ultimo.renglones.push(contenido);
    else grupos.push({ lista: esLista, renglones: [contenido] });
  });
  return grupos.map((g, i) =>
    g.lista ? (
      <ul key={i} className="list-disc pl-5 space-y-1.5">
        {g.renglones.map((r, j) => (
          <li key={j}>
            <Linea texto={r} tx={tx} />
          </li>
        ))}
      </ul>
    ) : (
      <p key={i}>
        {g.renglones.map((r, j) => (
          <span key={j}>
            {j > 0 && <br />}
            <Linea texto={r} tx={tx} />
          </span>
        ))}
      </p>
    )
  );
}

export default function AvisoContenido({ aviso, tx }) {
  const { estilo } = aviso;
  return (
    <div
      style={{
        fontFamily: cssFuente(estilo.fuente),
        fontSize: `${estilo.tamano}px`,
        textAlign: estilo.alineacion === "justificado" ? "justify" : "left",
      }}
    >
      <h1
        className="font-bold tracking-tight text-slate-900 leading-tight"
        style={{ fontSize: `${Math.round(estilo.tamano_titulos * 1.6)}px`, textAlign: "left" }}
      >
        {aviso.titulo}
      </h1>
      <p className="mt-2 text-slate-500" style={{ fontSize: "0.87em", textAlign: "left" }}>
        {tx.nombre_sistema} · Última actualización: {aviso.actualizacion}
      </p>

      <div className="mt-8 space-y-8 leading-relaxed text-slate-700">
        {aviso.secciones.map((s, i) => (
          <section key={i}>
            <h2 className="font-semibold text-slate-900" style={{ fontSize: `${estilo.tamano_titulos}px`, textAlign: "left" }}>
              <Linea texto={s.titulo} tx={tx} />
            </h2>
            <div className="mt-2 space-y-3">
              {s.texto.split(/\n\s*\n/).map((b, j) => (
                <Bloque key={j} texto={b} tx={tx} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
