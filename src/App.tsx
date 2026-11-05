import { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import RtlLayout from "layouts/rtl";
import AdminLayout from "layouts/admin";
import AuthLayout from "layouts/auth";
import { actualizarEdadesHistoriasClinicas } from "utils/edadPaciente";

const App = () => {
  // La edad se deriva de la fecha de nacimiento: al iniciar se recalcula
  // para que pase el tiempo que pase (meses/años) quede siempre vigente.
  useEffect(() => {
    actualizarEdadesHistoriasClinicas();
  }, []);

  return (
    <Routes>
      <Route path="auth/*" element={<AuthLayout />} />
      <Route path="admin/*" element={<AdminLayout />} />
      <Route path="rtl/*" element={<RtlLayout />} />
      <Route path="/" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
};

export default App;
