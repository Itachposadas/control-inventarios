// Primero el tema (claro u oscuro), para que la página no se dibuje con el equivocado
import "./config/tema";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { cargarLogos } from "./utils/logos";
import { cargarTextos } from "./utils/textos";
import { cargarModulos } from "./utils/modulos";
import { cargarCampos } from "./utils/campos";
import { cargarCatalogos } from "./utils/catalogos";
import { cargarInicio } from "./utils/inicio";
import { cargarColores } from "./utils/colores";

// Lo que configura el superusuario: logotipos, textos institucionales, módulos,
// campos de formularios, catálogos, página de inicio y colores (sin esperar: mientras tanto se usa la caché)
cargarLogos();
cargarTextos();
cargarModulos();
cargarCampos();
cargarCatalogos();
cargarInicio();
cargarColores();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);