import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";

import App from "./App";
import { inicializarPersistencia } from "utils/persistencia";
import { cargarAlimentos } from "data/alimentos";

const root = ReactDOM.createRoot(document.getElementById("root"));

// Esperar a que se carguen los datos desde los archivos (si corre en Tauri)
// antes de renderizar, para que React lea el localStorage ya hidratado.
async function arrancar() {
  try {
    await inicializarPersistencia();
  } catch (e) {
    console.error("Error inicializando la persistencia:", e);
  }

  // Cargar la lista editable de alimentos (localStorage / alimentos.json).
  cargarAlimentos();

  root.render(
    <BrowserRouter>
      <App />
    </BrowserRouter>
  );
}

arrancar();
