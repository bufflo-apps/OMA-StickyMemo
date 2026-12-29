//! OMA-StickyMemo core v4: split from the BuffloALL v11 memo module.
//! v4 adds #tags, checklist lines, due dates and trash (soft delete).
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
    /// #tags extracted from text (v4). Kept in sync on every save.
    #[serde(default)]
    pub tags: Vec<String>,
    /// Due date as unix secs of local midnight; 0 = no due date (v4).
    #[serde(default)]
    pub due_at: i64,
    /// When the memo was moved to trash; 0 = active (v4).
    #[serde(default)]
    pub trashed_at: i64,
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
    // active first (pinned, then newest), trash last (recently trashed first)
    memos.sort_by(|a, b| {
        (a.trashed_at != 0).cmp(&(b.trashed_at != 0))
            .then(b.pinned.cmp(&a.pinned))
            .then(b.trashed_at.cmp(&a.trashed_at))
            .then(b.created_at.cmp(&a.created_at))
            .then(b.id.cmp(&a.id))
    });
}

/// Active memos matching the query in text or #tags (trash excluded).
pub fn filter_memos<'a>(memos: &'a [Memo], query: &str) -> Vec<&'a Memo> {
    let q = query.trim().to_lowercase();
    let qtag = q.strip_prefix('#').unwrap_or(&q);
    memos.iter().filter(|m| m.trashed_at == 0).filter(|m| {
        q.is_empty() || m.text.to_lowercase().contains(&q)
            || m.tags.iter().any(|t| t.to_lowercase().contains(qtag))
    }).collect()
}

/// Trashed memos, most recently trashed first.
pub fn trashed_memos(memos: &[Memo]) -> Vec<&Memo> {
    let mut v: Vec<&Memo> = memos.iter().filter(|m| m.trashed_at != 0).collect();
    v.sort_by(|a, b| b.trashed_at.cmp(&a.trashed_at).then(b.id.cmp(&a.id)));
    v
}

/// Extract #tags from text. A tag is '#' at the start or after whitespace,
/// followed by letters/digits/'_'/'-' (Hangul included). "# heading" with
/// a space is a markdown heading, not a tag. Order kept, duplicates removed.
pub fn extract_tags(text: &str) -> Vec<String> {
    let mut tags: Vec<String> = Vec::new();
    let chars: Vec<char> = text.chars().collect();
    let mut i = 0;
    while i < chars.len() {
        if chars[i] == '#' && (i == 0 || chars[i - 1].is_whitespace()) {
            let mut j = i + 1;
            while j < chars.len() && (chars[j].is_alphanumeric() || chars[j] == '_' || chars[j] == '-') { j += 1; }
            if j > i + 1 {
                let tag: String = chars[i + 1..j].iter().collect();
                if !tags.iter().any(|t| t.eq_ignore_ascii_case(&tag)) { tags.push(tag); }
                i = j;
                continue;
            }
        }
        i += 1;
    }
    tags
}

/// All tags on active memos with counts, most used first then name.
pub fn all_tags(memos: &[Memo]) -> Vec<(String, usize)> {
    let mut counts: Vec<(String, usize)> = Vec::new();
    for m in memos.iter().filter(|m| m.trashed_at == 0) {
        for t in &m.tags {
            match counts.iter_mut().find(|(n, _)| n.eq_ignore_ascii_case(t)) {
                Some(e) => e.1 += 1,
                None => counts.push((t.clone(), 1)),
            }
        }
    }
    counts.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.to_lowercase().cmp(&b.0.to_lowercase())));
    counts
}

/// (done, total) for "- [ ]" / "- [x]" checklist lines.
pub fn checklist_progress(text: &str) -> (usize, usize) {
    let (mut done, mut total) = (0, 0);
    for line in text.lines() {
        let l = line.trim_start();
        if l.starts_with("- [ ]") || l.starts_with("* [ ]") { total += 1; }
        else if l.starts_with("- [x]") || l.starts_with("- [X]")
            || l.starts_with("* [x]") || l.starts_with("* [X]") { total += 1; done += 1; }
    }
    (done, total)
}

/// Toggle the nth (0-based) checklist line. None when there is no such line.
pub fn toggle_checklist(text: &str, index: usize) -> Option<String> {
    let mut seen = 0;
    let mut out: Vec<String> = Vec::new();
    let mut changed = false;
    for line in text.lines() {
        let trimmed = line.trim_start();
        let indent = &line[..line.len() - trimmed.len()];
        let is_item = ["- [ ]", "- [x]", "- [X]", "* [ ]", "* [x]", "* [X]"]
            .iter().any(|p| trimmed.starts_with(p));
        if is_item {
            if seen == index {
                let checked = trimmed.as_bytes()[3] != b' ';
                let mark = if checked { ' ' } else { 'x' };
                out.push(format!("{}{} [{}]{}", indent, &trimmed[..1], mark, &trimmed[5..]));
                changed = true;
                seen += 1;
                continue;
            }
            seen += 1;
        }
        out.push(line.to_string());
    }
    if changed { Some(out.join("\n")) } else { None }
}

/// Whole days from today (local midnight secs) to the due date.
/// None when no due date; negative = overdue.
pub fn due_days(due_at: i64, today_start: i64) -> Option<i64> {
    if due_at == 0 { None } else { Some((due_at - today_start).div_euclid(86400)) }
}

/// Move a memo to trash (soft delete). False when not found / already trashed.
pub fn trash_memo(memos: &mut [Memo], id: u64, now: i64) -> bool {
    match memos.iter_mut().find(|m| m.id == id && m.trashed_at == 0) {
        Some(m) => { m.trashed_at = now; true }
        None => false,
    }
}

/// Bring a memo back from trash. False when not found / not trashed.
pub fn untrash_memo(memos: &mut [Memo], id: u64) -> bool {
    match memos.iter_mut().find(|m| m.id == id && m.trashed_at != 0) {
        Some(m) => { m.trashed_at = 0; true }
        None => false,
    }
}

/// Permanently delete one memo (only from trash in the UI).
pub fn delete_forever(memos: &mut Vec<Memo>, id: u64) -> bool {
    let before = memos.len();
    memos.retain(|m| m.id != id);
    memos.len() != before
}

/// Permanently delete every trashed memo. Returns how many were removed.
pub fn empty_trash(memos: &mut Vec<Memo>) -> usize {
    let before = memos.len();
    memos.retain(|m| m.trashed_at == 0);
    before - memos.len()
}

/// Keep derived fields in sync: tags from text, valid color.
/// Returns true when something changed.
pub fn normalize_memos(memos: &mut [Memo]) -> bool {
    let mut changed = assign_memo_colors(memos);
    for m in memos.iter_mut() {
        let tags = extract_tags(&m.text);
        if tags != m.tags { m.tags = tags; changed = true; }
    }
    changed
}

/// Restore a deleted memo (undo). Keeps its text, dates, pin and color;
/// if the id is taken meanwhile it gets a fresh id. Returns false for
/// empty text.
pub fn restore_memo(memos: &mut Vec<Memo>, mut memo: Memo) -> bool {
    if memo.text.trim().is_empty() { return false; }
    memo.trashed_at = 0;
    memo.tags = extract_tags(&memo.text);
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
fn json_escape(s: &str) -> String {
    s.replace('\\', "\\\\").replace('"', "\\\"")
        .replace('\n', "\\n").replace('\r', "\\r").replace('\t', "\\t")
}

pub fn export_json(memos: &[Memo]) -> String {
    // manual serialization keeps the core free of a serde_json dependency
    let mut out = String::from("[\n");
    for (i, m) in memos.iter().enumerate() {
        let tags = m.tags.iter().map(|t| format!("\"{}\"", json_escape(t)))
            .collect::<Vec<_>>().join(", ");
        out.push_str(&format!(
            "  {{\"id\": {}, \"text\": \"{}\", \"created_at\": {}, \"pinned\": {}, \"color\": \"{}\", \"updated_at\": {}, \"tags\": [{}], \"due_at\": {}, \"trashed_at\": {}}}{}\n",
            m.id, json_escape(&m.text), m.created_at, m.pinned, m.color, m.updated_at,
            tags, m.due_at, m.trashed_at,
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
    if added > 0 { normalize_memos(memos); sort_memos(memos); }
    added
}
