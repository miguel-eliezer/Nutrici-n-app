use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};
use tauri::Manager;

/// Devuelve (y crea si no existe) la carpeta base de datos:
/// Documentos\Nutrición App
fn carpeta_base(app: &tauri::AppHandle) -> Result<PathBuf, String> {
  let docs = app
    .path()
    .document_dir()
    .map_err(|e| format!("No se pudo obtener la carpeta Documentos: {e}"))?;
  let dir = docs.join("Nutrición App");
  fs::create_dir_all(&dir).map_err(|e| format!("No se pudo crear la carpeta de datos: {e}"))?;
  Ok(dir)
}

/// Resuelve una ruta relativa dentro de la carpeta base, evitando salir de ella.
fn ruta_segura(base: &Path, relativa: &str) -> Result<PathBuf, String> {
  let rel = relativa.replace('\\', "/");
  if rel.contains("..") || rel.starts_with('/') {
    return Err("Ruta no permitida".into());
  }
  Ok(base.join(rel))
}

fn recorrer(base: &Path, actual: &Path, salida: &mut HashMap<String, String>) {
  let entradas = match fs::read_dir(actual) {
    Ok(e) => e,
    Err(_) => return,
  };
  for entrada in entradas.flatten() {
    let ruta = entrada.path();
    if ruta.is_dir() {
      recorrer(base, &ruta, salida);
    } else if ruta.extension().and_then(|e| e.to_str()) == Some("json") {
      if let Ok(rel) = ruta.strip_prefix(base) {
        let rel_str = rel.to_string_lossy().replace('\\', "/");
        if let Ok(contenido) = fs::read_to_string(&ruta) {
          salida.insert(rel_str, contenido);
        }
      }
    }
  }
}

/// Ruta absoluta de la carpeta de datos.
#[tauri::command]
fn ruta_base(app: tauri::AppHandle) -> Result<String, String> {
  Ok(carpeta_base(&app)?.to_string_lossy().to_string())
}

/// Lee todos los .json de la carpeta y devuelve { rutaRelativa: contenido }.
#[tauri::command]
fn leer_archivos(app: tauri::AppHandle) -> Result<HashMap<String, String>, String> {
  let base = carpeta_base(&app)?;
  let mut resultado = HashMap::new();
  recorrer(&base, &base, &mut resultado);
  Ok(resultado)
}

/// Escribe un archivo dentro de la carpeta base (crea subcarpetas si hace falta).
#[tauri::command]
fn escribir_archivo(
  app: tauri::AppHandle,
  ruta: String,
  contenido: String,
) -> Result<(), String> {
  let base = carpeta_base(&app)?;
  let destino = ruta_segura(&base, &ruta)?;
  if let Some(padre) = destino.parent() {
    fs::create_dir_all(padre).map_err(|e| e.to_string())?;
  }
  fs::write(&destino, contenido).map_err(|e| format!("No se pudo escribir {ruta}: {e}"))?;
  Ok(())
}

/// Elimina un archivo dentro de la carpeta base.
#[tauri::command]
fn eliminar_archivo(app: tauri::AppHandle, ruta: String) -> Result<(), String> {
  let base = carpeta_base(&app)?;
  let destino = ruta_segura(&base, &ruta)?;
  if destino.exists() {
    fs::remove_file(&destino).map_err(|e| e.to_string())?;
  }
  Ok(())
}

/// Abre la carpeta de datos en el Explorador de archivos.
#[tauri::command]
fn abrir_carpeta(app: tauri::AppHandle) -> Result<(), String> {
  let base = carpeta_base(&app)?;
  #[cfg(target_os = "windows")]
  {
    std::process::Command::new("explorer")
      .arg(base.as_os_str())
      .spawn()
      .map_err(|e| e.to_string())?;
  }
  #[cfg(not(target_os = "windows"))]
  {
    let _ = base;
  }
  Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_updater::Builder::new().build())
    .plugin(tauri_plugin_process::init())
    .invoke_handler(tauri::generate_handler![
      ruta_base,
      leer_archivos,
      escribir_archivo,
      eliminar_archivo,
      abrir_carpeta
    ])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
