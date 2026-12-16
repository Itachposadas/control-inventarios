// Primero el tema (claro u oscuro), para que la página no se dibuje con el equivocado
import "./config/tema";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { cargarLogos } from "./utils/logos";
import { cargarTextos } from "./utils/textos";

// Logotipos y textos institucionales que cambió el superusuario (sin esperar:
// mientras tanto se usan los de la caché)
cargarLogos();
cargarTextos();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);