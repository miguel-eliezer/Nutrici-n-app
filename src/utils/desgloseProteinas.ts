/**
 * Desglose de las fuentes proteicas por SUBGRUPO (res, aves, cerdo, pescados,
 * mariscos, huevos, embutidos, vísceras, legumbres, soya, suplementos).
 *
 * Responde a S3.2 (incluir grupos y subgrupos de alimentos) y S3.6
 * (distinguir tipos de carnes, pescados, legumbres y otras fuentes
 * proteicas): el grupo de intercambio por sí solo no dice de qué proteína se
 * trata, así que se agrega el detalle sin cambiar los totales.
 */
import { ALIMENTOS, grupoPrincipal, subgrupoDeAlimento } from "data/alimentos";
import type { GrupoAlimento } from "data/alimentos";
import { kcalDelItem, porcionesTipicasAlimento } from "./ingestaHabitual";

export interface FilaDesgloseProteina {
  /** id del subgrupo ("res", "pescado", "legumbres"...). */
  clave: string;
  /** Etiqueta para mostrar ("Res", "Pescados"...). */
  nombre: string;
  grupo: GrupoAlimento;
  porciones: number;
  kcal: number;
}

const ORDEN_GRUPOS: GrupoAlimento[] = ["proteinas_animales", "proteinas_vegetales"];

/**
 * Porciones y kcal de cada subgrupo de proteína consumido en el recordatorio.
 * Solo devuelve filas con consumo (> 0), ordenadas por grupo y luego por
 * porciones descendentes.
 */
export function desgloseProteinas(recordatorio: any[]): FilaDesgloseProteina[] {
  const acumulado: Record<string, FilaDesgloseProteina> = {};
  if (!Array.isArray(recordatorio)) return [];

  recordatorio.forEach((tiempo: any) => {
    const items = Array.isArray(tiempo?.items) ? tiempo.items : [];
    items.forEach((item: any) => {
      const id = String(item?.alimentoId || "");
      const alim = id ? ALIMENTOS.find((a) => a.id === id) : undefined;
      if (!alim) return;
      const grupo = grupoPrincipal(alim);
      if (!grupo || !ORDEN_GRUPOS.includes(grupo)) return;

      let porciones = porcionesTipicasAlimento(alim, item?.medida, item?.cantidadValor);
      if (porciones <= 0) {
        const manual = parseFloat(String(item?.porciones ?? "").replace(",", "."));
        if (Number.isFinite(manual) && manual > 0) porciones = manual;
      }
      if (porciones <= 0) return;

      const clave = alim.subgrupo || (grupo === "proteinas_vegetales" ? "legumbres" : "otros");
      const kcal = kcalDelItem(item, alim);
      if (!acumulado[clave]) {
        acumulado[clave] = {
          clave,
          nombre: subgrupoDeAlimento(alim) || "Otros",
          grupo,
          porciones: 0,
          kcal: 0,
        };
      }
      acumulado[clave].porciones += porciones;
      acumulado[clave].kcal += kcal;
    });
  });

  return Object.values(acumulado)
    .map((f) => ({
      ...f,
      porciones: Math.round(f.porciones * 2) / 2,
      kcal: Math.round(f.kcal),
    }))
    .sort(
      (a, b) =>
        ORDEN_GRUPOS.indexOf(a.grupo) - ORDEN_GRUPOS.indexOf(b.grupo) ||
        b.porciones - a.porciones ||
        a.nombre.localeCompare(b.nombre)
    );
}
