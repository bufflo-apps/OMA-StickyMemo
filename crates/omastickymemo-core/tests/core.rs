use omastickymemo_core::*;

fn memo(id: u64, text: &str, created_at: i64, pinned: bool) -> Memo {
    Memo { id, text: text.into(), created_at, pinned, color: String::new(), updated_at: 0 }
}

#[test]
fn sort_pinned_then_date_and_filter() {
    let mut v = vec![memo(1, "old", 100, false), memo(2, "new", 300, false), memo(3, "pin", 50, true)];
    sort_memos(&mut v);
    assert_eq!(v.iter().map(|m| m.id).collect::<Vec<_>>(), vec![3, 2, 1]);
    assert_eq!(next_memo_id(&v), 4);
    assert_eq!(filter_memos(&v, "NE").len(), 1);
    assert_eq!(filter_memos(&v, "").len(), 3);
    assert_eq!(filter_memos(&v, "  ").len(), 3);
}

#[test]
fn colors_twelve_random_saved_and_cycle() {
    assert_eq!(MEMO_COLORS.len(), 12);
    // old BuffloALL memos.json without color/updated_at still loads
    let old: Vec<Memo> = serde_json::from_str(
        r##"[{"id":1,"text":"ls -la","created_at":100,"pinned":false}]"##,
    ).unwrap();
    assert_eq!(old[0].color, "");
    assert_eq!(old[0].updated_at, 0);
    let mut v: Vec<Memo> = (1..=12u64).map(|id| memo(id, &format!("m{id}"), id as i64, false)).collect();
    assert!(assign_memo_colors(&mut v));
    assert!(v.iter().all(|m| is_valid_color(&m.color)));
    let before: Vec<String> = v.iter().map(|m| m.color.clone()).collect();
    assert!(!assign_memo_colors(&mut v)); // stable once saved
    assert_eq!(v.iter().map(|m| m.color.clone()).collect::<Vec<_>>(), before);
    let distinct: std::collections::BTreeSet<&String> = v.iter().map(|m| &m.color).collect();
    assert!(distinct.len() >= 6, "only {} colors used", distinct.len());
    // new memo color never repeats the avoided one
    for seed in 0..50u64 {
        assert_ne!(new_memo_color(seed, MEMO_COLORS[0]), MEMO_COLORS[0]);
        assert!(is_valid_color(&new_memo_color(seed, "")));
    }
    // color-change cycles through all 12 and wraps
    let mut c = MEMO_COLORS[0];
    for _ in 0..12 { c = next_color(c); }
    assert_eq!(c, MEMO_COLORS[0]);
    assert_eq!(next_color("red"), MEMO_COLORS[0]);
    assert!(!is_valid_color("red"));
}

#[test]
fn restore_deleted_memo_undo() {
    let mut v = vec![memo(1, "keep", 100, false)];
    let mut gone = memo(2, "deleted note", 200, true);
    gone.color = MEMO_COLORS[3].into();
    assert!(restore_memo(&mut v, gone.clone()));
    assert_eq!(v.len(), 2);
    assert_eq!(v[0].text, "deleted note"); // pinned first again
    assert_eq!(v[0].color, MEMO_COLORS[3]); // color kept
    assert_eq!(v[0].created_at, 200);
    // restoring again with a taken id renumbers instead of colliding
    assert!(restore_memo(&mut v, gone));
    let ids: std::collections::BTreeSet<u64> = v.iter().map(|m| m.id).collect();
    assert_eq!(ids.len(), 3);
    assert!(!restore_memo(&mut v, memo(9, "   ", 300, false)));
}

#[test]
fn export_json_roundtrips() {
    let mut m = memo(7, "line1\nline2 \"quoted\" \\ path", 123, true);
    m.color = MEMO_COLORS[0].into(); m.updated_at = 456;
    let json = export_json(&[m.clone()]);
    let back: Vec<Memo> = serde_json::from_str(&json).unwrap();
    assert_eq!(back, vec![m]);
    assert_eq!(export_json(&[]), "[\n]\n");
}

#[test]
fn merge_import_skips_duplicates_and_renumbers() {
    let mut v = vec![memo(5, "same", 100, false)];
    let imported = vec![memo(1, "same", 100, false), memo(1, "fresh", 200, true), memo(2, "  ", 300, false)];
    assert_eq!(merge_memos(&mut v, imported), 1);
    assert_eq!(v.len(), 2);
    assert_eq!(v[0].text, "fresh"); // pinned first after merge sort
    assert!(v.iter().all(|m| is_valid_color(&m.color)));
    let ids: std::collections::BTreeSet<u64> = v.iter().map(|m| m.id).collect();
    assert_eq!(ids.len(), 2);
    assert_eq!(merge_memos(&mut v, vec![memo(9, "fresh", 200, true)]), 0);
}
