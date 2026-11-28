import React, { useEffect, useMemo, useState } from "react";
import Card from "components/card";
import Modal from "components/Modal";
import { MdAdd, MdDelete, MdEdit, MdSearch } from "react-icons/md";
import {
  CATALOGO_MEDICAMENTOS,
  cargarCatalogoMedicamentos,
  generarIdCatalogo,
  reemplazarCatalogoMedicamentos,
  type ItemCatalogoMedicamentos,
  type TipoCatalogoMedicamento,
} from "data/catalogoMedicamentos";
import {
  VIA_ADMINISTRACION_LABELS,
  type ViaAdministracion,
} from "views/admin/pacientes/types";

const inputCls =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white";
const labelCls = "mb-1 block text-xs font-medium text-gray-600";

const itemVacio = (tipo: TipoCatalogoMedicamento): ItemCatalogoMedicamentos => ({
  id: generarIdCatalogo("nuevo"),
  tipo,
  nombre: "",
  marcas: [],
  via: tipo === "medicamento" ? "oral" : "",
  composicion: "",
  objetivo: "",
  presentaciones: [],
  componentes: [],
  verificado: false,
});

const aLista = (texto: string): string[] =>
  texto
    .split(/[,\n]/)
    .map((x) => x.trim())
    .filter(Boolean);

const MedicamentosPage = () => {
  const [lista, setLista] = useState<ItemCatalogoMedicamentos[]>([]);
  const [mensaje, setMensaje] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<"todos" | TipoCatalogoMedicamento>("todos");
  const [editando, setEditando] = useState<ItemCatalogoMedicamentos | null>(null);

  useEffect(() => {
    cargarCatalogoMedicamentos();
    setLista(CATALOGO_MEDICAMENTOS.map((i) => ({ ...i })));
  }, []);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return lista
      .filter((i) => {
        if (filtroTipo !== "todos" && i.tipo !== filtroTipo) return false;
        if (!q) return true;
        return [
          i.nombre,
          (i.marcas || []).join(" "),
          i.clase,
          i.composicion,
          i.objetivo,
          i.consideracionNutricional,
          (i.presentaciones || []).join(" "),
          (i.componentes || []).join(" "),
        ]
          .filter(Boolean)
          .some((campo) => String(campo).toLowerCase().includes(q));
      })
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  }, [lista, busqueda, filtroTipo]);

  const persistir = (nueva: ItemCatalogoMedicamentos[]) => {
    setLista(nueva);
    reemplazarCatalogoMedicamentos(nueva);
  };

  const abrirNuevo = (tipo: TipoCatalogoMedicamento) => {
    setEditando(itemVacio(tipo));
    setBusqueda("");
  };

  const cerrar = () => setEditando(null);

  const guardarItem = () => {
    if (!editando || !editando.nombre.trim()) {
      setMensaje("El nombre es obligatorio.");
      return;
    }
    const existe = lista.some((i) => i.id === editando.id);
    const limpio = { ...editando, nombre: editando.nombre.trim() };
    const nueva = existe
      ? lista.map((i) => (i.id === limpio.id ? limpio : i))
      : [limpio, ...lista];
    persistir(nueva);
    setEditando(null);
    setMensaje(`"${limpio.nombre}" guardado en el catálogo.`);
  };

  const eliminar = (id: string) => {
    if (!window.confirm("¿Eliminar este elemento del catálogo?")) return;
    persistir(lista.filter((i) => i.id !== id));
    setMensaje("Elemento eliminado.");
  };

  /* Verificación desactivada a pedido:
  const alternarVerificado = (id: string) => {
    persistir(
      lista.map((i) => (i.id === id ? { ...i, verificado: !i.verificado } : i)),
    );
  };
  */

  const actualizar = (campo: keyof ItemCatalogoMedicamentos, valor: any) => {
    setEditando((prev) => (prev ? { ...prev, [campo]: valor } : prev));
  };

  const esSuplemento = editando?.tipo === "suplemento";

  return (
    <div className="flex w-full flex-col gap-5 px-2 md:px-4 lg:px-6">
      <div className="mt-3 flex flex-col items-center gap-2">
        <h2 className="text-center text-2xl font-bold text-brand-700 md:text-3xl">
          MEDICAMENTOS Y SUPLEMENTOS
        </h2>
      </div>

      <Card extra="w-full p-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <MdSearch className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, principio activo, marca o presentación..."
              className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand-500"
            />
          </div>
          <select
            value={filtroTipo}
            onChange={(e) =>
              setFiltroTipo(e.target.value as "todos" | TipoCatalogoMedicamento)
            }
            className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-navy-700 outline-none focus:border-brand-500"
          >
            <option value="todos">Todos</option>
            <option value="medicamento">Medicamentos</option>
            <option value="suplemento">Suplementos</option>
          </select>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-gray-500">
            {filtrados.length} de {lista.length} elementos
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => abrirNuevo("medicamento")}
              className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-navy-700 transition hover:border-brand-400 hover:text-brand-600"
            >
              <MdAdd className="h-5 w-5" /> Agregar medicamento
            </button>
            <button
              type="button"
              onClick={() => abrirNuevo("suplemento")}
              className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-navy-700 transition hover:border-brand-400 hover:text-brand-600"
            >
              <MdAdd className="h-5 w-5" /> Agregar suplemento
            </button>
            {/* Botón oculto a pedido (conservar por si se reactiva):
            <button
              type="button"
              onClick={restaurar}
              className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-700 transition hover:bg-amber-100"
              title="Volver a la lista base de fábrica"
            >
              Restaurar lista base
            </button>
            */}
          </div>
        </div>
        {mensaje && (
          <p className="mt-3 text-sm font-medium text-brand-600">{mensaje}</p>
        )}
      </Card>

      <Card extra="w-full p-0 overflow-hidden">
        <div className="max-h-[70vh] overflow-auto">
          <table className="w-full min-w-[1280px] text-sm">
            <thead className="sticky top-0 z-10 bg-brand-500 text-xs uppercase tracking-wide text-white">
              <tr>
                <th className="w-32 px-3 py-3 text-left font-bold">Tipo</th>
                <th className="w-64 px-3 py-3 text-left font-bold">Nombre</th>
                <th className="w-56 px-3 py-3 text-left font-bold">Marcas</th>
                <th className="w-48 px-3 py-3 text-left font-bold">Presentaciones</th>
                <th className="px-3 py-3 text-left font-bold">
                  Vía / composición / uso
                </th>
                {/* Verificación desactivada a pedido:
                <th className="w-32 px-3 py-3 text-center font-bold">Verificado</th>
                */}
                <th className="w-24 px-3 py-3 text-center font-bold">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((item) => (
                <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-3 py-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        item.tipo === "suplemento"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-brand-100 text-brand-700"
                      }`}
                    >
                      {item.tipo === "suplemento" ? "Suplemento" : "Medicamento"}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      value={item.nombre}
                      onChange={(e) => {
                        const nombre = e.target.value;
                        setLista((prev) =>
                          prev.map((i) => (i.id === item.id ? { ...i, nombre } : i)),
                        );
                      }}
                      onBlur={() => reemplazarCatalogoMedicamentos(lista)}
                      placeholder="Nombre / principio activo"
                      title={item.nombre}
                      className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-sm font-semibold text-navy-700 outline-none hover:border-gray-200 focus:border-brand-500 focus:bg-white"
                    />
                    {(item.clase) && (
                      <p className="px-2 text-[11px] text-gray-400">{item.clase}</p>
                    )}
                  </td>
                  <td className="px-3 py-2 text-xs text-navy-700">
                    {(item.marcas || []).length > 0
                      ? (item.marcas || []).join(", ")
                      : <span className="italic text-amber-600">Sin registrar</span>}
                  </td>
                  <td className="px-3 py-2 text-xs text-navy-700">
                    {(item.presentaciones || []).join(", ") || "—"}
                  </td>
                  <td className="px-3 py-2 text-xs text-navy-700">
                    {item.tipo === "medicamento"
                      ? (item.via
                          ? VIA_ADMINISTRACION_LABELS[item.via as ViaAdministracion] || item.via
                          : "—")
                      : [item.composicion, item.objetivo].filter(Boolean).join(" · ") || "—"}
                    {item.consideracionNutricional && (
                      <p className="mt-1 text-[11px] text-gray-500">
                        {item.consideracionNutricional}
                      </p>
                    )}
                  </td>
                  {/* Verificación desactivada a pedido:
                  <td className="px-3 py-2 text-center">
                    <button
                      type="button"
                      onClick={() => alternarVerificado(item.id)}
                      title="Marcar como verificado (confirmar composición, concentración y presentación)"
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                        item.verificado
                          ? "bg-green-100 text-green-700 hover:bg-green-200"
                          : "bg-amber-100 text-amber-700 hover:bg-amber-200"
                      }`}
                    >
                      <MdVerified className="h-3.5 w-3.5" />
                      {item.verificado ? "Verificado" : "Por verificar"}
                    </button>
                  </td>
                  */}
                  <td className="px-3 py-2">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditando({ ...item })}
                        className="rounded-lg bg-gray-50 p-1.5 text-gray-500 transition hover:bg-brand-50 hover:text-brand-600"
                        title="Editar"
                      >
                        <MdEdit className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => eliminar(item.id)}
                        className="rounded-lg bg-red-50 p-1.5 text-red-500 transition hover:bg-red-100"
                        title="Eliminar"
                      >
                        <MdDelete className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtrados.length === 0 && (
          <p className="p-6 text-center text-sm text-gray-500">
            No se encontraron medicamentos ni suplementos.
          </p>
        )}
      </Card>

      <Modal
        isOpen={!!editando}
        onClose={cerrar}
        title={
          editando?.id && lista.some((i) => i.id === editando.id)
            ? "Editar elemento"
            : esSuplemento
              ? "Agregar suplemento"
              : "Agregar medicamento"
        }
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={cerrar}
              className="rounded-xl bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={guardarItem}
              className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600"
            >
              Guardar
            </button>
          </>
        }
      >
        {editando && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Tipo</label>
                <select
                  value={editando.tipo}
                  onChange={(e) => actualizar("tipo", e.target.value)}
                  className={inputCls}
                >
                  <option value="medicamento">Medicamento</option>
                  <option value="suplemento">Suplemento</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Nombre / principio activo *</label>
                <input
                  type="text"
                  value={editando.nombre}
                  onChange={(e) => actualizar("nombre", e.target.value)}
                  placeholder="Ej: Metformina, Omega-3..."
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Marcas (separadas por coma)</label>
              <input
                type="text"
                value={(editando.marcas || []).join(", ")}
                onChange={(e) => actualizar("marcas", aLista(e.target.value))}
                placeholder="Ej: Glucophage, Dabex"
                className={inputCls}
              />
            </div>

            <div>
              {esSuplemento ? (
                <div>
                  <label className={labelCls}>Composición</label>
                  <input
                    type="text"
                    value={editando.composicion || ""}
                    onChange={(e) => actualizar("composicion", e.target.value)}
                    placeholder="Ej: EPA/DHA 1000 mg"
                    className={inputCls}
                  />
                </div>
              ) : (
                <div>
                  <label className={labelCls}>Vía habitual</label>
                  <select
                    value={editando.via || "oral"}
                    onChange={(e) => actualizar("via", e.target.value)}
                    className={inputCls}
                  >
                    {(Object.keys(VIA_ADMINISTRACION_LABELS) as ViaAdministracion[]).map(
                      (v) => (
                        <option key={v} value={v}>
                          {VIA_ADMINISTRACION_LABELS[v]}
                        </option>
                      ),
                    )}
                  </select>
                </div>
              )}
            </div>

            {esSuplemento && (
              <div>
                <label className={labelCls}>Uso habitual</label>
                <input
                  type="text"
                  value={editando.objetivo || ""}
                  onChange={(e) => actualizar("objetivo", e.target.value)}
                  placeholder="Ej: Apoyo inmune, recuperación muscular"
                  className={inputCls}
                />
              </div>
            )}

            {/* Datos del catálogo de medicamentos (base diabetes v1.2) */}
            {!esSuplemento && (
              <div className="space-y-3 border-t border-gray-100 pt-3 dark:border-gray-700">
                <p className="text-xs font-semibold text-gray-600">
                  Datos del catálogo de medicamentos
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>Clase / perfil de acción</label>
                    <input
                      type="text"
                      value={editando.clase || ""}
                      onChange={(e) => actualizar("clase", e.target.value)}
                      placeholder="Ej: Biguanida, Inhibidor SGLT2"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Presentaciones / concentraciones</label>
                    <input
                      type="text"
                      value={(editando.presentaciones || []).join(", ")}
                      onChange={(e) => actualizar("presentaciones", aLista(e.target.value))}
                      placeholder="Ej: 500 mg, 850 mg"
                      className={inputCls}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Consideración nutricional</label>
                  <textarea
                    rows={3}
                    value={editando.consideracionNutricional || ""}
                    onChange={(e) => actualizar("consideracionNutricional", e.target.value)}
                    placeholder="Ej: Riesgo de hipoglucemia si se omiten comidas."
                    className={inputCls}
                  />
                </div>
                {/* Verificación desactivada a pedido:
                <label className="flex items-center gap-2 text-xs text-navy-700">
                  <input
                    type="checkbox"
                    checked={!!editando.verificado}
                    onChange={(e) => actualizar("verificado", e.target.checked)}
                  />
                  Verificado (composición, concentración y presentación confirmadas
                  en fuente fiable)
                </label>
                */}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default MedicamentosPage;
