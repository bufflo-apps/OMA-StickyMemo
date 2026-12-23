//! OMA-StickyMemo core: split from the BuffloALL v11 memo module.
//! Same memo schema (id/text/created_at/pinned/color) so a BuffloALL
//! memos.json can be imported as-is; updated_at is additive with a default.
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Memo {
    pub id: u64,
    pub text: String,
    pub created_at: i64, // unix secs
    #[serde(default)]
    pub pinned: bool,
    /// post-it background color (hex). Empty in old memos.json files;
    /// assigned on load and saved back.
    #[serde(default)]
    pub color: String,
    #[serde(default)]
    pub updated_at: i64,
}

/// Post-it background palette (12 colors, same as BuffloALL).
pub const MEMO_COLORS: &[&str] = &[
    "#fff59d", "#ffccbc", "#f8bbd0", "#e1bee7", "#d1c4e9", "#c5cae9",
    "#bbdefb", "#b2ebf2", "#b2dfdb", "#c8e6c9", "#dcedc8", "#ffe0b2",
];

pub fn memo_color_for_seed(seed: u64) -> &'static str {
    let mut x = seed.wrapping_add(0x9e3779b97f4a7c15);
    x ^= x >> 12; x ^= x << 25; x ^= x >> 27;
    MEMO_COLORS[((x.wrapping_mul(0x2545f4914f6cdd1d)) % MEMO_COLORS.len() as u64) as usize]
}

/// Pick a random-looking color for a new memo, avoiding `avoid` (the most
/// recent memo's color) so consecutive notes differ.
pub fn new_memo_color(seed: u64, avoid: &str) -> String {
    let c = memo_color_for_seed(seed);
    if c == avoid {
        memo_color_for_seed(seed ^ 0x5deece66d).to_string()
    } else {
        c.to_string()
    }
}

pub fn is_valid_color(color: &str) -> bool { MEMO_COLORS.contains(&color) }

/// Next color in the palette after `current` (color-change button).
pub fn next_color(current: &str) -> &'static str {
    match MEMO_COLORS.iter().position(|c| *c == current) {
        Some(i) => MEMO_COLORS[(i + 1) % MEMO_COLORS.len()],
        None => MEMO_COLORS[0],
    }
}

/// Give every memo without a (valid) color one, deterministically by id
/// so existing memos keep the same color. Returns true when changed.
pub fn assign_memo_colors(memos: &mut [Memo]) -> bool {
    let mut changed = false;
    for m in memos.iter_mut() {
        if !is_valid_color(&m.color) {
            m.color = memo_color_for_seed(m.id.wrapping_mul(2654435761)).to_string();
            changed = true;
        }
    }
    changed
}

pub fn sort_memos(memos: &mut [Memo]) {
    // pinned first, then newest first
    memos.sort_by(|a, b| b.pinned.cmp(&a.pinned).then(b.created_at.cmp(&a.created_at)).then(b.id.cmp(&a.id)));
}

pub fn filter_memos<'a>(memos: &'a [Memo], query: &str) -> Vec<&'a Memo> {
    let q = query.trim().to_lowercase();
    if q.is_empty() { return memos.iter().collect(); }
    memos.iter().filter(|m| m.text.to_lowercase().contains(&q)).collect()
}

/// Restore a deleted memo (undo). Keeps its text, dates, pin and color;
/// if the id is taken meanwhile it gets a fresh id. Returns false for
/// empty text.
pub fn restore_memo(memos: &mut Vec<Memo>, mut memo: Memo) -> bool {
    if memo.text.trim().is_empty() { return false; }
    if memos.iter().any(|m| m.id == memo.id) { memo.id = next_memo_id(memos); }
    if !is_valid_color(&memo.color) {
        memo.color = memo_color_for_seed(memo.id.wrapping_mul(2654435761)).to_string();
    }
    memos.push(memo);
    sort_memos(memos);
    true
}

/// Backup file content: the same JSON schema as memos.json, pretty-printed,
/// so a backup can be read back by merge_memos after parsing.
pub fn export_json(memos: &[Memo]) -> String {
    // manual serialization keeps the core free of a serde_json dependency
    let mut out = String::from("[\n");
    for (i, m) in memos.iter().enumerate() {
        let text = m.text.replace('\\', "\\\\").replace('"', "\\\"")
            .replace('\n', "\\n").replace('\r', "\\r").replace('\t', "\\t");
        out.push_str(&format!(
            "  {{\"id\": {}, \"text\": \"{}\", \"created_at\": {}, \"pinned\": {}, \"color\": \"{}\", \"updated_at\": {}}}{}\n",
            m.id, text, m.created_at, m.pinned, m.color, m.updated_at,
            if i + 1 == memos.len() { "" } else { "," }));
    }
    out.push_str("]\n");
    out
}

pub fn next_memo_id(memos: &[Memo]) -> u64 {
    memos.iter().map(|m| m.id).max().unwrap_or(0) + 1
}

/// Merge imported memos (e.g. from BuffloALL) into `memos`.
/// Duplicates (same text + created_at) are skipped; imported ids are
/// re-numbered so they never collide. Returns how many were added.
pub fn merge_memos(memos: &mut Vec<Memo>, imported: Vec<Memo>) -> usize {
    let mut added = 0;
    for mut m in imported {
        if m.text.trim().is_empty() { continue; }
        if memos.iter().any(|x| x.text == m.text && x.created_at == m.created_at) { continue; }
        m.id = next_memo_id(memos);
        memos.push(m);
        added += 1;
    }
    if added > 0 { assign_memo_colors(memos); sort_memos(memos); }
    added
}
