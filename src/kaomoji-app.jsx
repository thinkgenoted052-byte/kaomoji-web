import { useState, useEffect, useRef } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "./firebase";

// ── Firebase ──────────────────────────────────────────────
const DOC_REF       = doc(db, "kaomoji", "items");
const TAGS_DOC_REF  = doc(db, "kaomoji", "tags");

const INITIAL_ITEMS = [
  { id: 1, kao: "ᶻz ₍^_ ̫ _^₎", tags: ["sleepy"], date: "2026-07-12" },
  { id: 2, kao: "。･ﾟ･(つд`ﾟ)･ﾟ･", tags: ["sad"], date: "2026-07-12" },
  { id: 3, kao: "(ﾒ ﾟ皿ﾟ)ﾒ", tags: ["angry"], date: "2026-07-12" },
  { id: 4, kao: "(｡•̀ᴗ-)✧", tags: ["happy"], date: "2026-07-12" },
  { id: 5, kao: "ʕっ•ᴥ•ʔっ", tags: ["cute"], date: "2026-07-12" },
  { id: 6, kao: "( ´ ▽ ` )ﾉ", tags: ["happy"], date: "2026-07-12" },
  { id: 7, kao: "Σ(°ロ°)", tags: ["surprise"], date: "2026-07-12" },
  { id: 8, kao: "(￣ω￣)", tags: ["smug"], date: "2026-07-12" },
];

// ── Helpers ───────────────────────────────────────────────
function copyToClipboard(text) {
  navigator.clipboard?.writeText(text).catch(() => {
    const el = document.createElement("textarea");
    el.value = text; document.body.appendChild(el);
    el.select(); document.execCommand("copy");
    document.body.removeChild(el);
  });
}

// ── Kaomoji Card ──────────────────────────────────────────
function KaoCard({ item, onDelete, onEdit, filterTag, setFilterTag, copied, setCopied }) {
  const [hovered, setHovered] = useState(false);

  const handleCopy = (e) => {
    e.stopPropagation();
    copyToClipboard(item.kao);
    setCopied(item.id);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={handleCopy}
      title="Click to copy"
      style={{
        background: hovered ? "#1a1a24" : "#14141c",
        border: `1px solid ${hovered ? "#ff6b8a44" : "#1e1e2a"}`,
        borderRadius: 16, padding: "18px 16px 14px",
        cursor: "pointer", position: "relative",
        transition: "all 0.18s ease",
        transform: hovered ? "translateY(-3px)" : "none",
        boxShadow: hovered ? "0 8px 28px rgba(255,107,138,0.12)" : "0 2px 8px rgba(0,0,0,0.3)",
        display: "flex", flexDirection: "column", gap: 10,
      }}>

      {/* Kaomoji text */}
      <div style={{
        fontFamily: "'Zen Kurenaido', 'Noto Sans JP', sans-serif",
        fontSize: "clamp(15px, 2.5vw, 20px)",
        color: "#f0f0f8",
        lineHeight: 1.5,
        letterSpacing: "0.05em",
        wordBreak: "break-all",
        animation: hovered ? "kaoFloat 0.4s ease" : "none",
        textAlign: "center",
        minHeight: 40,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        {item.kao}
      </div>

      {/* Copy feedback */}
      {copied === item.id && (
        <div style={{
          position: "absolute", top: 8, right: 10,
          fontSize: 10, color: "#ff6b8a", fontFamily: "Inter, sans-serif",
          fontWeight: 700, letterSpacing: "0.08em",
          animation: "fadeIn 0.15s ease",
        }}>COPIED</div>
      )}

      {/* Bottom row: tags + date + actions */}
      <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
        {item.tags.map(t => (
          <span key={t} onClick={e => { e.stopPropagation(); setFilterTag(filterTag === t ? "" : t); }}
            style={{
              fontSize: 10, padding: "2px 7px", borderRadius: 20, cursor: "pointer",
              background: filterTag === t ? "#ff6b8a22" : "#1e1e2a",
              color: filterTag === t ? "#ff6b8a" : "#555",
              border: `1px solid ${filterTag === t ? "#ff6b8a44" : "#2a2a38"}`,
              fontFamily: "Inter, sans-serif", fontWeight: 600, letterSpacing: "0.04em",
              transition: "all 0.15s",
            }}>#{t}</span>
        ))}
        <div style={{ marginLeft: "auto", display: "flex", gap: 5, alignItems: "center" }}>
          <span style={{ fontSize: 9, color: "#333", fontFamily: "Inter, sans-serif" }}>{item.date}</span>
          <button onClick={e => { e.stopPropagation(); onEdit(item); }} title="Edit"
            style={{ background: "none", border: "none", cursor: "pointer", color: "#333", fontSize: 13, lineHeight: 1, padding: 2, transition: "color 0.15s" }}
            onMouseEnter={e => e.currentTarget.style.color = "#888"}
            onMouseLeave={e => e.currentTarget.style.color = "#333"}>✎</button>
          <button onClick={e => { e.stopPropagation(); onDelete(item.id); }} title="Delete"
            style={{ background: "none", border: "none", cursor: "pointer", color: "#333", fontSize: 13, lineHeight: 1, padding: 2, transition: "color 0.15s" }}
            onMouseEnter={e => e.currentTarget.style.color = "#ff4466"}
            onMouseLeave={e => e.currentTarget.style.color = "#333"}>×</button>
        </div>
      </div>
    </div>
  );
}

// ── Add / Edit Modal ──────────────────────────────────────
function KaoModal({ initial, knownTags, onSave, onClose }) {
  const [kao, setKao]         = useState(initial?.kao || "");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags]       = useState(initial?.tags || []);
  const inputRef = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const addTag = () => {
    const t = tagInput.trim().toLowerCase().replace(/\s+/g, "-");
    if (t && !tags.includes(t)) setTags(prev => [...prev, t]);
    setTagInput("");
  };

  const removeTag = (t) => setTags(prev => prev.filter(x => x !== t));

  return (
    <div onClick={e => { if (e.target === e.currentTarget) onClose(); }} style={{
      position: "fixed", inset: 0, background: "rgba(5,5,10,0.8)", zIndex: 1000,
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <div style={{
        background: "#14141c", border: "1px solid #2a2a38", borderRadius: 20,
        padding: 28, width: 440, maxWidth: "95vw",
        boxShadow: "0 24px 64px rgba(0,0,0,0.6)",
        fontFamily: "Inter, sans-serif",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: "#f0f0f8" }}>
            {initial ? "Edit" : "Add kaomoji"}
          </span>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#444", cursor: "pointer", fontSize: 18, lineHeight: 1 }}>×</button>
        </div>

        {/* Kaomoji input */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#444", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 7 }}>Kaomoji</label>
          <input ref={inputRef} value={kao} onChange={e => setKao(e.target.value)}
            placeholder="(｡•̀ᴗ-)✧"
            style={{
              width: "100%", padding: "10px 14px", borderRadius: 10,
              border: "1px solid #2a2a38", background: "#0e0e12",
              color: "#f0f0f8", fontSize: 18, fontFamily: "'Zen Kurenaido', sans-serif",
              outline: "none", boxSizing: "border-box", letterSpacing: "0.06em",
              transition: "border-color 0.15s",
            }}
            onFocus={e => e.target.style.borderColor = "#ff6b8a55"}
            onBlur={e => e.target.style.borderColor = "#2a2a38"}
            onKeyDown={e => e.key === "Enter" && !e.shiftKey && onSave({ kao: kao.trim(), tags })} />
        </div>

        {/* Preview */}
        {kao.trim() && (
          <div style={{
            marginBottom: 16, padding: "10px 14px", borderRadius: 10,
            background: "#0e0e12", border: "1px solid #1e1e2a",
            fontSize: 22, textAlign: "center", color: "#f0f0f8",
            fontFamily: "'Zen Kurenaido', sans-serif", letterSpacing: "0.05em",
          }}>
            {kao}
          </div>
        )}

        {/* Tags */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#444", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 7 }}>Tags</label>

          {/* Current tags */}
          {tags.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 9 }}>
              {tags.map(t => (
                <span key={t} style={{
                  padding: "3px 9px", borderRadius: 20, fontSize: 11, fontFamily: "Inter, sans-serif",
                  background: "#ff6b8a18", color: "#ff6b8a", border: "1px solid #ff6b8a33",
                  display: "inline-flex", alignItems: "center", gap: 5, fontWeight: 600,
                }}>
                  #{t}
                  <span onClick={() => removeTag(t)} style={{ cursor: "pointer", opacity: 0.6, fontSize: 13 }}>×</span>
                </span>
              ))}
            </div>
          )}

          {/* Known tags quick-add */}
          {knownTags.filter(t => !tags.includes(t)).length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 9 }}>
              {knownTags.filter(t => !tags.includes(t)).map(t => (
                <span key={t} onClick={() => setTags(prev => [...prev, t])} style={{
                  padding: "2px 8px", borderRadius: 20, fontSize: 10, cursor: "pointer",
                  background: "#1e1e2a", color: "#444", border: "1px solid #2a2a38",
                  fontFamily: "Inter, sans-serif", fontWeight: 600, transition: "all 0.15s",
                }}
                  onMouseEnter={e => { e.currentTarget.style.color = "#888"; e.currentTarget.style.borderColor = "#444"; }}
                  onMouseLeave={e => { e.currentTarget.style.color = "#444"; e.currentTarget.style.borderColor = "#2a2a38"; }}>
                  +{t}
                </span>
              ))}
            </div>
          )}

          {/* New tag input */}
          <div style={{ display: "flex", gap: 7 }}>
            <input value={tagInput} onChange={e => setTagInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
              placeholder="New tag…"
              style={{
                flex: 1, padding: "7px 11px", borderRadius: 8, border: "1px solid #2a2a38",
                background: "#0e0e12", color: "#f0f0f8", fontSize: 12,
                fontFamily: "Inter, sans-serif", outline: "none", transition: "border-color 0.15s",
              }}
              onFocus={e => e.target.style.borderColor = "#ff6b8a55"}
              onBlur={e => e.target.style.borderColor = "#2a2a38"} />
            <button onClick={addTag} style={{
              padding: "7px 14px", borderRadius: 8, border: "none",
              background: "#1e1e2a", color: "#666", fontSize: 12, cursor: "pointer",
              fontFamily: "Inter, sans-serif", fontWeight: 600, transition: "all 0.15s",
            }}
              onMouseEnter={e => { e.currentTarget.style.background = "#2a2a38"; e.currentTarget.style.color = "#aaa"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "#1e1e2a"; e.currentTarget.style.color = "#666"; }}>
              Add
            </button>
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: "flex", gap: 9, justifyContent: "flex-end" }}>
          <button onClick={onClose} style={{
            padding: "9px 18px", borderRadius: 9, border: "1px solid #2a2a38",
            background: "transparent", color: "#555", fontSize: 13, cursor: "pointer",
            fontFamily: "Inter, sans-serif", transition: "all 0.15s",
          }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "#444"; e.currentTarget.style.color = "#888"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "#2a2a38"; e.currentTarget.style.color = "#555"; }}>
            Cancel
          </button>
          <button onClick={() => { if (kao.trim()) onSave({ kao: kao.trim(), tags }); }} style={{
            padding: "9px 18px", borderRadius: 9, border: "none",
            background: "#ff6b8a", color: "#0e0e12", fontSize: 13, fontWeight: 700,
            cursor: "pointer", fontFamily: "Inter, sans-serif", transition: "opacity 0.15s",
          }}
            onMouseEnter={e => e.currentTarget.style.opacity = "0.85"}
            onMouseLeave={e => e.currentTarget.style.opacity = "1"}>
            {initial ? "Save" : "Add"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Tag Manager Modal ─────────────────────────────────────
function TagManagerModal({ knownTags, itemsByTag, onDeleteTag, onClose }) {
  return (
    <div onClick={e => { if (e.target === e.currentTarget) onClose(); }} style={{
      position: "fixed", inset: 0, background: "rgba(5,5,10,0.8)", zIndex: 1000,
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <div style={{
        background: "#14141c", border: "1px solid #2a2a38", borderRadius: 20,
        padding: 28, width: 380, maxWidth: "95vw",
        boxShadow: "0 24px 64px rgba(0,0,0,0.6)", fontFamily: "Inter, sans-serif",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: "#f0f0f8" }}>Manage tags</span>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#444", cursor: "pointer", fontSize: 18 }}>×</button>
        </div>
        {knownTags.length === 0 ? (
          <p style={{ color: "#444", fontSize: 13 }}>No tags yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {knownTags.map(t => (
              <div key={t} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "#0e0e12", borderRadius: 9, border: "1px solid #1e1e2a" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                  <span style={{ fontSize: 13, color: "#ff6b8a", fontWeight: 600 }}>#{t}</span>
                  <span style={{ fontSize: 11, color: "#333" }}>{itemsByTag[t] || 0} items</span>
                </div>
                <button onClick={() => onDeleteTag(t)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "#333", fontSize: 16, lineHeight: 1, transition: "color 0.15s" }}
                  onMouseEnter={e => e.currentTarget.style.color = "#ff4466"}
                  onMouseLeave={e => e.currentTarget.style.color = "#333"}>×</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────
export default function KaomojiApp() {
  const [items, setItems]           = useState([]);
  const [knownTags, setKnownTags]   = useState([]);
  const [loading, setLoading]       = useState(true);
  const [saving, setSaving]         = useState(false);
  const [saveMsg, setSaveMsg]       = useState("");
  const [filterTag, setFilterTag]   = useState("");
  const [search, setSearch]         = useState("");
  const [sortBy, setSortBy]         = useState("date-desc");
  const [showAdd, setShowAdd]       = useState(false);
  const [editItem, setEditItem]     = useState(null);
  const [showTagMgr, setShowTagMgr] = useState(false);
  const [copied, setCopied]         = useState(null);

  // ── Firebase load ──────────────────────────────────────
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const snap = await getDoc(DOC_REF);
        if (snap.exists()) setItems(snap.data().list || []);
        else { await setDoc(DOC_REF, { list: INITIAL_ITEMS }); setItems(INITIAL_ITEMS); }
        const tagSnap = await getDoc(TAGS_DOC_REF);
        if (tagSnap.exists()) setKnownTags(tagSnap.data().list || []);
        else {
          const defaultTags = ["happy","sad","angry","cute","sleepy","surprise","smug"];
          setKnownTags(defaultTags);
          await setDoc(TAGS_DOC_REF, { list: defaultTags });
        }
      } catch (e) { console.error(e); setSaveMsg("⚠ Firebase unreachable"); }
      setLoading(false);
    })();
  }, []);

  // ── Persist ────────────────────────────────────────────
  const persist = async (newItems, newTags) => {
    setSaving(true);
    try {
      await setDoc(DOC_REF, { list: newItems });
      if (newTags !== undefined) await setDoc(TAGS_DOC_REF, { list: newTags });
      setSaveMsg("✓");
      setTimeout(() => setSaveMsg(""), 1800);
    } catch { setSaveMsg("⚠"); setTimeout(() => setSaveMsg(""), 3000); }
    setSaving(false);
  };

  // ── CRUD ───────────────────────────────────────────────
  const handleSave = async ({ kao, tags }) => {
    let newItems;
    if (editItem) {
      newItems = items.map(i => i.id === editItem.id ? { ...i, kao, tags } : i);
      setEditItem(null);
    } else {
      const maxId = items.reduce((m, i) => Math.max(m, i.id), 0);
      newItems = [...items, { id: maxId + 1, kao, tags, date: new Date().toISOString().slice(0, 10) }];
    }
    // merge new tags
    const newOnes = tags.filter(t => !knownTags.includes(t));
    const updatedTags = newOnes.length ? [...knownTags, ...newOnes] : knownTags;
    setItems(newItems); setKnownTags(updatedTags);
    setShowAdd(false);
    await persist(newItems, newOnes.length ? updatedTags : undefined);
  };

  const handleDelete = async (id) => {
    const newItems = items.filter(i => i.id !== id);
    setItems(newItems);
    await persist(newItems);
  };

  const handleDeleteTag = async (tag) => {
    if (!window.confirm(`Delete tag #${tag}? It will be removed from all kaomoji.`)) return;
    const newItems = items.map(i => i.tags.includes(tag) ? { ...i, tags: i.tags.filter(t => t !== tag) } : i);
    const newTags  = knownTags.filter(t => t !== tag);
    setItems(newItems); setKnownTags(newTags);
    await persist(newItems, newTags);
  };

  // ── Derived ────────────────────────────────────────────
  const filtered = items
    .filter(i => {
      const q = search.toLowerCase();
      return (!q || i.kao.toLowerCase().includes(q) || i.tags.some(t => t.includes(q)))
          && (!filterTag || i.tags.includes(filterTag));
    })
    .sort((a, b) => sortBy === "date-asc" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date));

  const itemsByTag = {};
  for (const i of items) for (const t of i.tags) itemsByTag[t] = (itemsByTag[t] || 0) + 1;

  // ── Render ─────────────────────────────────────────────
  return (
    <div style={{ minHeight: "100vh", background: "#0e0e12", color: "#f0f0f8", fontFamily: "Inter, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Zen+Kurenaido&family=Inter:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #0e0e12; }
        ::-webkit-scrollbar-thumb { background: #2a2a38; border-radius: 3px; }
        @keyframes kaoFloat {
          0%   { transform: translateY(0) scale(1); }
          40%  { transform: translateY(-6px) scale(1.06); }
          70%  { transform: translateY(-3px) scale(1.03); }
          100% { transform: translateY(0) scale(1); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* ── Header ── */}
      <header style={{
        position: "sticky", top: 0, zIndex: 100,
        background: "#0e0e12cc", backdropFilter: "blur(12px)",
        borderBottom: "1px solid #1e1e2a",
        padding: "0 28px", height: 58,
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16,
      }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 9 }}>
          <h1 style={{ fontFamily: "'Zen Kurenaido', sans-serif", fontSize: 20, fontWeight: 400, color: "#ff6b8a", letterSpacing: "0.04em" }}>
            顔文字Web
          </h1>
          <span style={{ fontSize: 11, color: "#333", fontWeight: 500 }}>{items.length} items</span>
          {saving && <span style={{ fontSize: 10, color: "#444" }}>saving…</span>}
          {saveMsg && <span style={{ fontSize: 11, color: saveMsg.includes("✓") ? "#4ecf7f" : "#ff4466", fontWeight: 700 }}>{saveMsg}</span>}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          {/* Search */}
          <div style={{
            display: "flex", alignItems: "center", gap: 8,
            background: "#14141c", border: "1px solid #1e1e2a", borderRadius: 10,
            padding: "6px 12px", width: 200, transition: "border-color 0.15s",
          }}
            onFocusCapture={e => e.currentTarget.style.borderColor = "#ff6b8a44"}
            onBlurCapture={e => e.currentTarget.style.borderColor = "#1e1e2a"}>
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="#333" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="6.5" cy="6.5" r="4.5"/><line x1="10" y1="10" x2="14" y2="14"/>
            </svg>
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search…"
              style={{ border: "none", outline: "none", background: "transparent", color: "#f0f0f8", fontSize: 13, width: "100%" }} />
          </div>

          {/* Sort */}
          <select value={sortBy} onChange={e => setSortBy(e.target.value)}
            style={{ padding: "6px 10px", borderRadius: 9, border: "1px solid #1e1e2a", background: "#14141c", color: "#666", fontSize: 12, cursor: "pointer", fontFamily: "Inter, sans-serif", outline: "none" }}>
            <option value="date-desc">Newest</option>
            <option value="date-asc">Oldest</option>
          </select>

          {/* Tag manager */}
          <button onClick={() => setShowTagMgr(true)} style={{
            padding: "6px 13px", borderRadius: 9, border: "1px solid #1e1e2a",
            background: "#14141c", color: "#555", fontSize: 12, cursor: "pointer",
            fontFamily: "Inter, sans-serif", fontWeight: 600, transition: "all 0.15s",
          }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "#2a2a38"; e.currentTarget.style.color = "#888"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "#1e1e2a"; e.currentTarget.style.color = "#555"; }}>
            Tags
          </button>

          {/* Add */}
          <button onClick={() => { setEditItem(null); setShowAdd(true); }} style={{
            padding: "6px 16px", borderRadius: 9, border: "none",
            background: "#ff6b8a", color: "#0e0e12", fontSize: 13, fontWeight: 700,
            cursor: "pointer", fontFamily: "Inter, sans-serif", transition: "opacity 0.15s",
          }}
            onMouseEnter={e => e.currentTarget.style.opacity = "0.85"}
            onMouseLeave={e => e.currentTarget.style.opacity = "1"}>
            + Add
          </button>
        </div>
      </header>

      {/* ── Tag filter pills ── */}
      {knownTags.length > 0 && (
        <div style={{ padding: "12px 28px 0", display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <span onClick={() => setFilterTag("")} style={{
            padding: "3px 10px", borderRadius: 20, fontSize: 11, cursor: "pointer", fontWeight: 600,
            background: !filterTag ? "#ff6b8a18" : "#14141c",
            color: !filterTag ? "#ff6b8a" : "#444",
            border: `1px solid ${!filterTag ? "#ff6b8a33" : "#1e1e2a"}`,
            transition: "all 0.15s",
          }}>All</span>
          {knownTags.map(t => (
            <span key={t} onClick={() => setFilterTag(filterTag === t ? "" : t)} style={{
              padding: "3px 10px", borderRadius: 20, fontSize: 11, cursor: "pointer", fontWeight: 600,
              background: filterTag === t ? "#ff6b8a18" : "#14141c",
              color: filterTag === t ? "#ff6b8a" : "#444",
              border: `1px solid ${filterTag === t ? "#ff6b8a33" : "#1e1e2a"}`,
              transition: "all 0.15s",
            }}>#{t} <span style={{ opacity: 0.5 }}>({itemsByTag[t] || 0})</span></span>
          ))}
        </div>
      )}

      {/* ── Grid ── */}
      <main style={{ padding: "18px 28px 48px" }}>
        {loading ? (
          <div style={{ textAlign: "center", paddingTop: 80, color: "#333", fontSize: 14 }}>Connecting…</div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: "center", paddingTop: 80, color: "#2a2a38", fontSize: 14 }}>
            {search || filterTag ? "No results." : "No kaomoji yet — click + Add to start!"}
          </div>
        ) : (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
            gap: 12,
          }}>
            {filtered.map(item => (
              <KaoCard key={item.id} item={item}
                onDelete={handleDelete}
                onEdit={i => { setEditItem(i); setShowAdd(true); }}
                filterTag={filterTag} setFilterTag={setFilterTag}
                copied={copied} setCopied={setCopied} />
            ))}
          </div>
        )}
      </main>

      {/* ── Modals ── */}
      {showAdd && (
        <KaoModal initial={editItem} knownTags={knownTags}
          onSave={handleSave}
          onClose={() => { setShowAdd(false); setEditItem(null); }} />
      )}
      {showTagMgr && (
        <TagManagerModal knownTags={knownTags} itemsByTag={itemsByTag}
          onDeleteTag={handleDeleteTag}
          onClose={() => setShowTagMgr(false)} />
      )}
    </div>
  );
}
