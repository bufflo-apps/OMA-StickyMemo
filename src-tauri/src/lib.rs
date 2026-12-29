// OMA-StickyMemo v4 - post-it memo cards split from BuffloALL v11.
// Square cards, 12 background colors (random on add, saved per memo),
// add / edit / delete (with confirm in the UI), search, pin, color change,
// copy. Everything auto-saves to a local file on each change; nothing runs
// automatically and there is no password/token.
use omastickymemo_core::*;
use serde_json::Value;
use std::path::PathBuf;

fn home_dir() -> PathBuf {
    std::env::var("HOME").map(PathBuf::from).unwrap_or_else(|_| PathBuf::from("."))
}
fn data_dir() -> PathBuf { home_dir().join(".local/share/omastickymemo") }
fn memos_path() -> PathBuf { data_dir().join("memos.json") }
fn settings_path() -> PathBuf { data_dir().join("settings.json") }
/// BuffloALL's memo file, only read when the user picks Import.
fn buffloall_memos_path() -> PathBuf { home_dir().join(".local/share/buffloall/memos.json") }

fn read_memos(path: &PathBuf) -> Option<Vec<Memo>> {
    std::fs::read_to_string(path).ok().and_then(|s| serde_json::from_str(&s).ok())
}

fn load_memos() -> Vec<Memo> {
    // fall back to the .bak copy if the main file is unreadable
    let mut v = read_memos(&memos_path())
        .or_else(|| read_memos(&memos_path().with_extension("json.bak")))
        .unwrap_or_default();
    if normalize_memos(&mut v) { let _ = save_memos(&v); }
    sort_memos(&mut v);
    v
}

/// Atomic-ish save: write tmp, keep previous as .bak, rename over.
fn save_memos(v: &[Memo]) -> Result<(), String> {
    std::fs::create_dir_all(data_dir()).map_err(|e| e.to_string())?;
    let p = memos_path();
    let tmp = p.with_extension("json.tmp");
    std::fs::write(&tmp, serde_json::to_string_pretty(v).unwrap()).map_err(|e| e.to_string())?;
    if p.exists() { let _ = std::fs::copy(&p, p.with_extension("json.bak")); }
    std::fs::rename(&tmp, &p).map_err(|e| e.to_string())
}

fn now_secs() -> i64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs() as i64).unwrap_or(0)
}

#[tauri::command]
fn memo_list() -> Vec<Memo> { load_memos() }

#[tauri::command]
fn memo_colors() -> Vec<String> { MEMO_COLORS.iter().map(|s| s.to_string()).collect() }

#[tauri::command]
fn memo_add(text: String, due_at: Option<i64>) -> Result<Vec<Memo>, String> {
    let text = text.trim().to_string();
    if text.is_empty() { return Err("empty memo".into()); }
    let mut v = load_memos();
    let seed = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos() as u64).unwrap_or(0);
    let avoid = v.first().map(|m| m.color.clone()).unwrap_or_default();
    let color = new_memo_color(seed, &avoid);
    let now = now_secs();
    let tags = extract_tags(&text);
    v.push(Memo { id: next_memo_id(&v), text, created_at: now, pinned: false, color, updated_at: now,
                  tags, due_at: due_at.unwrap_or(0), trashed_at: 0 });
    sort_memos(&mut v);
    save_memos(&v)?;
    Ok(v)
}

#[tauri::command]
fn memo_update(id: u64, text: String, due_at: Option<i64>) -> Result<Vec<Memo>, String> {
    let text = text.trim().to_string();
    if text.is_empty() { return Err("empty memo".into()); }
    let mut v = load_memos();
    let m = v.iter_mut().find(|m| m.id == id).ok_or("memo not found")?;
    m.tags = extract_tags(&text);
    m.text = text;
    if let Some(d) = due_at { m.due_at = d; }
    m.updated_at = now_secs();
    sort_memos(&mut v);
    save_memos(&v)?;
    Ok(v)
}

/// Soft delete: the memo goes to trash and can be restored there.
#[tauri::command]
fn memo_delete(id: u64) -> Result<Vec<Memo>, String> {
    let mut v = load_memos();
    if !trash_memo(&mut v, id, now_secs()) { return Err("memo not found".into()); }
    sort_memos(&mut v);
    save_memos(&v)?;
    Ok(v)
}

#[tauri::command]
fn memo_untrash(id: u64) -> Result<Vec<Memo>, String> {
    let mut v = load_memos();
    if !untrash_memo(&mut v, id) { return Err("memo not found".into()); }
    sort_memos(&mut v);
    save_memos(&v)?;
    Ok(v)
}

/// Permanent delete, only offered from the trash view after confirmation.
#[tauri::command]
fn memo_delete_forever(id: u64) -> Result<Vec<Memo>, String> {
    let mut v = load_memos();
    if !delete_forever(&mut v, id) { return Err("memo not found".into()); }
    save_memos(&v)?;
    Ok(v)
}

#[tauri::command]
fn memo_empty_trash() -> Result<Vec<Memo>, String> {
    let mut v = load_memos();
    empty_trash(&mut v);
    save_memos(&v)?;
    Ok(v)
}

/// Whole-list save used by the UI's debounced auto-save: the frontend
/// applies changes at once and sends the list here after a short pause,
/// so rapid edits (checklist toggles, pin/color) write the file once.
/// Tags/colors are normalized here so the file is always consistent.
#[tauri::command]
fn memo_save_all(memos: Vec<Memo>) -> Result<Vec<Memo>, String> {
    let mut v: Vec<Memo> = memos.into_iter().filter(|m| !m.text.trim().is_empty()).collect();
    normalize_memos(&mut v);
    sort_memos(&mut v);
    save_memos(&v)?;
    Ok(v)
}

/// Undo a delete: put the memo back exactly as it was.
#[tauri::command]
fn memo_restore(memo: Memo) -> Result<Vec<Memo>, String> {
    let mut v = load_memos();
    if !restore_memo(&mut v, memo) { return Err("empty memo".into()); }
    save_memos(&v)?;
    Ok(v)
}

fn downloads_dir() -> PathBuf {
    // XDG_DOWNLOAD_DIR from ~/.config/user-dirs.dirs (e.g. ~/다운로드)
    if let Ok(s) = std::fs::read_to_string(home_dir().join(".config/user-dirs.dirs")) {
        for line in s.lines() {
            if let Some(rest) = line.trim().strip_prefix("XDG_DOWNLOAD_DIR=") {
                let v = rest.trim().trim_matches('"')
                    .replace("$HOME", &home_dir().display().to_string());
                if !v.is_empty() { return PathBuf::from(v); }
            }
        }
    }
    home_dir().join("Downloads")
}

/// Local timestamp YYYYMMDD-HHMMSS from unix secs (KST offset applied by
/// the caller through TZ-independent civil conversion of UTC+9 for the
/// file name only; falls back gracefully for any offset-free use).
fn stamp(secs: i64) -> String {
    let s = secs + 9 * 3600; // Asia/Seoul, Bufflo's timezone
    let (days, rem) = (s.div_euclid(86400), s.rem_euclid(86400));
    let (hh, mm, ss) = (rem / 3600, (rem % 3600) / 60, rem % 60);
    // civil-from-days (Howard Hinnant's algorithm)
    let z = days + 719468;
    let era = z.div_euclid(146097);
    let doe = z.rem_euclid(146097);
    let yoe = (doe - doe/1460 + doe/36524 - doe/146096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365*yoe + yoe/4 - yoe/100);
    let mp = (5*doy + 2) / 153;
    let d = doy - (153*mp + 2)/5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = if m <= 2 { y + 1 } else { y };
    format!("{y:04}{m:02}{d:02}-{hh:02}{mm:02}{ss:02}")
}

#[derive(serde::Serialize)]
struct ExportResult { path: String, count: usize }

/// Write a backup copy of all memos into the Downloads folder.
/// Only runs from the Tools menu after the user confirms.
#[tauri::command]
fn memo_export_backup() -> Result<ExportResult, String> {
    let v = load_memos();
    let dir = downloads_dir();
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let path = dir.join(format!("omastickymemo-backup-{}.json", stamp(now_secs())));
    std::fs::write(&path, export_json(&v)).map_err(|e| e.to_string())?;
    Ok(ExportResult { path: path.display().to_string(), count: v.len() })
}

#[tauri::command]
fn memo_toggle_pin(id: u64) -> Result<Vec<Memo>, String> {
    let mut v = load_memos();
    let m = v.iter_mut().find(|m| m.id == id).ok_or("memo not found")?;
    m.pinned = !m.pinned;
    sort_memos(&mut v);
    save_memos(&v)?;
    Ok(v)
}

/// Set a specific palette color, or cycle to the next one when `color` is empty.
#[tauri::command]
fn memo_set_color(id: u64, color: String) -> Result<Vec<Memo>, String> {
    if !color.is_empty() && !is_valid_color(&color) { return Err("unknown color".into()); }
    let mut v = load_memos();
    let m = v.iter_mut().find(|m| m.id == id).ok_or("memo not found")?;
    m.color = if color.is_empty() { next_color(&m.color).to_string() } else { color };
    save_memos(&v)?;
    Ok(v)
}

#[derive(serde::Serialize)]
struct ImportResult { memos: Vec<Memo>, added: usize, found: bool }

/// Import memos from BuffloALL (read-only there; duplicates skipped).
/// Only runs from the Tools menu after the user confirms.
#[tauri::command]
fn memo_import_buffloall() -> Result<ImportResult, String> {
    let Some(imported) = read_memos(&buffloall_memos_path()) else {
        return Ok(ImportResult { memos: load_memos(), added: 0, found: false });
    };
    let mut v = load_memos();
    let added = merge_memos(&mut v, imported);
    if added > 0 { save_memos(&v)?; }
    Ok(ImportResult { memos: v, added, found: true })
}

#[tauri::command]
fn load_settings() -> Value {
    let p = settings_path();
    for cand in [p.clone(), p.with_extension("json.bak")] {
        if let Some(v) = std::fs::read_to_string(&cand).ok().and_then(|s| serde_json::from_str(&s).ok()) {
            return v;
        }
    }
    serde_json::json!({})
}

#[tauri::command]
fn save_settings(settings: Value) -> Result<(), String> {
    let p = settings_path();
    std::fs::create_dir_all(data_dir()).map_err(|e| e.to_string())?;
    let tmp = p.with_extension("json.tmp");
    std::fs::write(&tmp, serde_json::to_string_pretty(&settings).unwrap()).map_err(|e| e.to_string())?;
    if p.exists() { let _ = std::fs::copy(&p, p.with_extension("json.bak")); }
    std::fs::rename(&tmp, &p).map_err(|e| e.to_string())
}

#[tauri::command]
fn data_file_path() -> String { memos_path().display().to_string() }

/// Own process RSS in MB (Linux /proc), for the version-corner display.
#[tauri::command]
fn memory_usage() -> u64 {
    std::fs::read_to_string("/proc/self/status").ok()
        .and_then(|t| t.lines().find(|l| l.starts_with("VmRSS:"))
            .and_then(|l| l.split_whitespace().nth(1))
            .and_then(|v| v.parse::<u64>().ok()))
        .map(|kb| kb / 1024).unwrap_or(0)
}

pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            memo_list, memo_colors, memo_add, memo_update, memo_delete, memo_restore,
            memo_untrash, memo_delete_forever, memo_empty_trash, memo_save_all,
            memo_export_backup,
            memo_toggle_pin, memo_set_color, memo_import_buffloall,
            load_settings, save_settings, data_file_path, memory_usage
        ])
        .run(tauri::generate_context!())
        .expect("OMA-StickyMemo failed to start");
}

#[cfg(test)]
mod tests {
    use super::stamp;
    #[test]
    fn stamp_kst() {
        assert_eq!(stamp(0), "19700101-090000");
        assert_eq!(stamp(1766534400), "20251224-090000");
        assert_eq!(stamp(1798000000), "20261223-132640");
    }
}
