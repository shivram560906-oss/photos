import { useState, useEffect, useRef, useCallback } from "react";

// ─── STORAGE HELPERS ──────────────────────────────────────────────────────────
const loadData = async (key, def) => {
  try {
    const r = await window.storage.get(key);
    return r ? JSON.parse(r.value) : def;
  } catch { return def; }
};
const saveData = async (key, val) => {
  try { await window.storage.set(key, JSON.stringify(val)); } catch {}
};

// ─── UTILITIES ────────────────────────────────────────────────────────────────
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const fileToBase64 = (file) => new Promise((res) => {
  const r = new FileReader();
  r.onload = (e) => res(e.target.result);
  r.readAsDataURL(file);
});
const getFileType = (name = "", mime = "") => {
  const ext = name.split(".").pop()?.toLowerCase();
  const img = ["jpg","jpeg","png","gif","webp","svg","bmp","tiff"];
  const doc = ["pdf","doc","docx","xls","xlsx","ppt","pptx","txt","csv"];
  const vid = ["mp4","mov","avi","mkv","webm"];
  if (img.includes(ext) || mime.startsWith("image/")) return "photo";
  if (vid.includes(ext) || mime.startsWith("video/")) return "video";
  if (doc.includes(ext) || mime.includes("pdf") || mime.includes("document")) return "document";
  return "other";
};
const formatSize = (bytes) => {
  if (!bytes) return "0 B";
  const k = 1024, s = ["B","KB","MB","GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return (bytes / Math.pow(k, i)).toFixed(1) + " " + s[i];
};
const formatDate = (ts) => new Date(ts).toLocaleDateString("ne-NP", {
  year:"numeric", month:"short", day:"numeric"
});

// ─── ICONS ────────────────────────────────────────────────────────────────────
const Icon = ({ d, size = 20, color = "currentColor", className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d={d} />
  </svg>
);
const Icons = {
  photo: "M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z M15 13a3 3 0 11-6 0 3 3 0 016 0z",
  folder: "M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z",
  trash: "M3 6h18 M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6 M9 6V4h6v2",
  upload: "M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4 M17 8l-5-5-5 5 M12 3v12",
  search: "M21 21l-4.35-4.35 M17 11A6 6 0 115 11a6 6 0 0112 0z",
  plus: "M12 5v14 M5 12h14",
  settings: "M12 15a3 3 0 100-6 3 3 0 000 6z M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z",
  download: "M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4 M7 10l5 5 5-5 M12 3v12",
  edit: "M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7 M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z",
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  list: "M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01",
  close: "M18 6L6 18 M6 6l12 12",
  check: "M20 6L9 17l-5-5",
  restore: "M1 4v6h6 M23 20v-6h-6 M20.49 9A9 9 0 005.64 5.64L1 10 M23 14l-4.64 4.36A9 9 0 013.51 15",
  star: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
  heart: "M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z",
  account: "M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2 M12 11a4 4 0 100-8 4 4 0 000 8z",
  import: "M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4 M7 10l5 5 5-5 M12 3v12",
  backup: "M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v5 M14 21v-6 M11 18l3 3 3-3 M21 17h-6",
  doc: "M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z M14 2v6h6 M16 13H8 M16 17H8 M10 9H8",
  home: "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z M9 22V12h6v10",
  filter: "M22 3H2l8 9.46V19l4 2v-8.54L22 3z",
  more: "M12 5h.01 M12 12h.01 M12 19h.01",
  rename: "M17 3a2.828 2.828 0 114 4L7.5 20.5 2 22l1.5-5.5L17 3z",
  move: "M5 9l-3 3 3 3 M9 5l3-3 3 3 M15 19l-3 3-3-3 M19 9l3 3-3 3 M2 12h20 M12 2v20",
  lock: "M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2z M7 11V7a5 5 0 0110 0v4",
  google: "M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z",
};

// ─── STYLES ───────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Space+Mono:wght@400;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg: #0a0b0f;
    --bg2: #111318;
    --bg3: #1a1d24;
    --bg4: #232731;
    --accent: #6c63ff;
    --accent2: #a855f7;
    --accent3: #06b6d4;
    --gold: #f59e0b;
    --green: #10b981;
    --red: #ef4444;
    --text: #f0f2ff;
    --text2: #9ca3c8;
    --text3: #4b5280;
    --border: rgba(108,99,255,0.15);
    --glow: 0 0 30px rgba(108,99,255,0.25);
    --card-shadow: 0 8px 32px rgba(0,0,0,0.4);
    --r: 14px;
    --r2: 10px;
    --trans: all 0.2s cubic-bezier(0.4,0,0.2,1);
    font-family: 'Outfit', sans-serif;
  }

  body { background: var(--bg); color: var(--text); overflow: hidden; }

  .app { display: flex; height: 100vh; width: 100vw; overflow: hidden; }

  /* SIDEBAR */
  .sidebar {
    width: 240px; min-width: 240px; background: var(--bg2);
    border-right: 1px solid var(--border);
    display: flex; flex-direction: column;
    padding: 0; overflow-y: auto; overflow-x: hidden;
    transition: var(--trans);
    scrollbar-width: thin; scrollbar-color: var(--bg4) transparent;
  }
  .sidebar-logo {
    padding: 20px 20px 16px;
    display: flex; align-items: center; gap: 10px;
    border-bottom: 1px solid var(--border);
  }
  .logo-icon {
    width: 38px; height: 38px; border-radius: 10px;
    background: linear-gradient(135deg, var(--accent), var(--accent2));
    display: flex; align-items: center; justify-content: center;
    font-size: 18px; flex-shrink: 0;
    box-shadow: 0 0 20px rgba(108,99,255,0.4);
  }
  .logo-text { font-size: 16px; font-weight: 700; letter-spacing: -0.3px; }
  .logo-sub { font-size: 10px; color: var(--text3); font-family: 'Space Mono', monospace; }

  .sidebar-accounts {
    padding: 12px 16px 8px;
    border-bottom: 1px solid var(--border);
  }
  .sidebar-section-label {
    font-size: 10px; font-weight: 700; letter-spacing: 1.5px;
    color: var(--text3); text-transform: uppercase; margin-bottom: 8px;
  }
  .account-chip {
    display: flex; align-items: center; gap: 9px;
    padding: 8px 10px; border-radius: 10px;
    cursor: pointer; transition: var(--trans);
    margin-bottom: 3px; position: relative;
  }
  .account-chip:hover { background: var(--bg3); }
  .account-chip.active { background: linear-gradient(135deg, rgba(108,99,255,0.2), rgba(168,85,247,0.1)); border: 1px solid var(--border); }
  .account-avatar {
    width: 28px; height: 28px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 12px; font-weight: 700; flex-shrink: 0;
  }
  .account-info { flex: 1; min-width: 0; }
  .account-name { font-size: 12px; font-weight: 600; truncate: ellipsis; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .account-email { font-size: 10px; color: var(--text3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .account-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--green); flex-shrink: 0; }

  .nav-items { padding: 10px 12px; flex: 1; }
  .nav-item {
    display: flex; align-items: center; gap: 11px;
    padding: 9px 12px; border-radius: 10px;
    cursor: pointer; transition: var(--trans);
    margin-bottom: 2px; color: var(--text2); font-size: 13.5px; font-weight: 500;
  }
  .nav-item:hover { background: var(--bg3); color: var(--text); }
  .nav-item.active {
    background: linear-gradient(135deg, rgba(108,99,255,0.25), rgba(168,85,247,0.15));
    color: var(--text); border: 1px solid rgba(108,99,255,0.3);
  }
  .nav-badge {
    margin-left: auto; background: var(--accent); color: white;
    font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 20px; min-width: 18px; text-align: center;
  }

  .storage-bar { padding: 16px; border-top: 1px solid var(--border); }
  .storage-label { font-size: 11px; color: var(--text3); margin-bottom: 6px; display: flex; justify-content: space-between; }
  .storage-track { height: 5px; background: var(--bg4); border-radius: 10px; overflow: hidden; }
  .storage-fill { height: 100%; border-radius: 10px; background: linear-gradient(90deg, var(--accent), var(--accent2)); transition: width 0.5s ease; }

  /* MAIN */
  .main { flex: 1; display: flex; flex-direction: column; overflow: hidden; }

  .topbar {
    height: 62px; min-height: 62px;
    display: flex; align-items: center; gap: 12px;
    padding: 0 24px; background: var(--bg2);
    border-bottom: 1px solid var(--border);
  }
  .topbar-title { font-size: 18px; font-weight: 700; flex-shrink: 0; }

  .search-wrap {
    flex: 1; max-width: 480px;
    display: flex; align-items: center; gap: 10px;
    background: var(--bg3); border: 1px solid var(--border);
    border-radius: 12px; padding: 0 14px; height: 38px;
    transition: var(--trans);
  }
  .search-wrap:focus-within { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(108,99,255,0.15); }
  .search-wrap input {
    flex: 1; background: none; border: none; outline: none;
    color: var(--text); font-size: 13.5px; font-family: 'Outfit', sans-serif;
  }
  .search-wrap input::placeholder { color: var(--text3); }

  .topbar-actions { display: flex; align-items: center; gap: 8px; margin-left: auto; }
  .icon-btn {
    width: 36px; height: 36px; border-radius: 10px;
    background: var(--bg3); border: 1px solid var(--border);
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; transition: var(--trans); color: var(--text2);
    flex-shrink: 0;
  }
  .icon-btn:hover { background: var(--bg4); color: var(--text); border-color: var(--accent); }
  .icon-btn.active { background: rgba(108,99,255,0.2); color: var(--accent); border-color: var(--accent); }

  .btn {
    display: flex; align-items: center; gap: 7px;
    padding: 8px 16px; border-radius: 10px; border: none;
    font-size: 13px; font-weight: 600; cursor: pointer;
    font-family: 'Outfit', sans-serif; transition: var(--trans);
  }
  .btn-primary {
    background: linear-gradient(135deg, var(--accent), var(--accent2));
    color: white; box-shadow: 0 4px 15px rgba(108,99,255,0.35);
  }
  .btn-primary:hover { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(108,99,255,0.45); }
  .btn-ghost { background: var(--bg3); color: var(--text2); border: 1px solid var(--border); }
  .btn-ghost:hover { background: var(--bg4); color: var(--text); }
  .btn-danger { background: rgba(239,68,68,0.15); color: var(--red); border: 1px solid rgba(239,68,68,0.3); }
  .btn-danger:hover { background: rgba(239,68,68,0.25); }
  .btn-green { background: rgba(16,185,129,0.15); color: var(--green); border: 1px solid rgba(16,185,129,0.3); }
  .btn-green:hover { background: rgba(16,185,129,0.25); }

  /* CONTENT */
  .content {
    flex: 1; overflow-y: auto; overflow-x: hidden; padding: 20px 24px;
    scrollbar-width: thin; scrollbar-color: var(--bg4) transparent;
  }

  /* FILTER BAR */
  .filter-bar {
    display: flex; align-items: center; gap: 8px; margin-bottom: 18px;
    flex-wrap: wrap;
  }
  .filter-chip {
    padding: 5px 14px; border-radius: 20px; font-size: 12px; font-weight: 600;
    cursor: pointer; transition: var(--trans); border: 1px solid var(--border);
    background: var(--bg3); color: var(--text2);
  }
  .filter-chip:hover { border-color: var(--accent); color: var(--text); }
  .filter-chip.active { background: rgba(108,99,255,0.2); color: var(--accent); border-color: var(--accent); }

  /* GRID */
  .photos-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: 12px;
  }
  .photos-grid.list-view { grid-template-columns: 1fr; gap: 6px; }
  .photos-grid.large { grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }

  .photo-card {
    background: var(--bg3); border-radius: var(--r); overflow: hidden;
    border: 1px solid var(--border); cursor: pointer;
    transition: var(--trans); position: relative;
    animation: fadeIn 0.3s ease;
  }
  @keyframes fadeIn { from { opacity:0; transform: scale(0.95); } to { opacity:1; transform: scale(1); } }
  .photo-card:hover { transform: translateY(-3px); box-shadow: var(--glow), var(--card-shadow); border-color: var(--accent); }
  .photo-card.selected { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(108,99,255,0.4); }

  .photo-thumb {
    aspect-ratio: 1; overflow: hidden; position: relative; background: var(--bg4);
    display: flex; align-items: center; justify-content: center;
  }
  .photo-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .photo-thumb .type-icon { color: var(--text3); opacity: 0.5; }
  .photo-select {
    position: absolute; top: 8px; left: 8px; width: 24px; height: 24px;
    border-radius: 50%; background: var(--bg2); border: 2px solid var(--text3);
    display: flex; align-items: center; justify-content: center;
    opacity: 0; transition: var(--trans);
  }
  .photo-card:hover .photo-select, .photo-card.selected .photo-select { opacity: 1; }
  .photo-card.selected .photo-select { background: var(--accent); border-color: var(--accent); }

  .photo-fav {
    position: absolute; top: 8px; right: 8px;
    opacity: 0; transition: var(--trans);
  }
  .photo-card:hover .photo-fav, .photo-card.fav .photo-fav { opacity: 1; }

  .photo-info { padding: 9px 11px; }
  .photo-name { font-size: 12px; font-weight: 600; truncate: ellipsis; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-bottom: 3px; }
  .photo-meta { font-size: 10px; color: var(--text3); display: flex; gap: 8px; }

  /* LIST VIEW CARD */
  .list-card {
    display: flex; align-items: center; gap: 14px;
    background: var(--bg3); border-radius: var(--r2);
    padding: 10px 14px; border: 1px solid var(--border);
    cursor: pointer; transition: var(--trans);
    animation: fadeIn 0.2s ease;
  }
  .list-card:hover { background: var(--bg4); border-color: var(--accent); }
  .list-card.selected { border-color: var(--accent); background: rgba(108,99,255,0.1); }
  .list-thumb {
    width: 44px; height: 44px; border-radius: 8px; overflow: hidden;
    background: var(--bg4); flex-shrink: 0; display: flex; align-items: center; justify-content: center;
  }
  .list-thumb img { width: 100%; height: 100%; object-fit: cover; }
  .list-info { flex: 1; min-width: 0; }
  .list-name { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .list-meta { font-size: 11px; color: var(--text3); display: flex; gap: 12px; margin-top: 2px; }
  .list-actions { display: flex; gap: 6px; opacity: 0; transition: var(--trans); }
  .list-card:hover .list-actions { opacity: 1; }

  /* SECTION HEADER */
  .section-header {
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: 14px; margin-top: 8px;
  }
  .section-title { font-size: 15px; font-weight: 700; }
  .section-count { font-size: 11px; color: var(--text3); background: var(--bg3); padding: 3px 9px; border-radius: 20px; }

  /* FOLDER GRID */
  .folder-card {
    background: var(--bg3); border: 1px solid var(--border);
    border-radius: var(--r); padding: 18px 16px; cursor: pointer;
    transition: var(--trans); display: flex; flex-direction: column; gap: 10px;
    animation: fadeIn 0.3s ease;
  }
  .folder-card:hover { transform: translateY(-3px); box-shadow: var(--glow); border-color: var(--accent); }
  .folder-icon-wrap {
    width: 48px; height: 48px; border-radius: 12px;
    background: linear-gradient(135deg, var(--accent), var(--accent2));
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 4px 15px rgba(108,99,255,0.3);
  }
  .folder-name { font-size: 13.5px; font-weight: 600; }
  .folder-count { font-size: 11px; color: var(--text3); }
  .folder-previews { display: flex; gap: 4px; margin-top: 4px; }
  .folder-preview { width: 36px; height: 36px; border-radius: 6px; overflow: hidden; background: var(--bg4); flex-shrink: 0; }
  .folder-preview img { width: 100%; height: 100%; object-fit: cover; }

  /* MODAL */
  .modal-overlay {
    position: fixed; inset: 0; background: rgba(0,0,0,0.85);
    backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center;
    z-index: 1000; padding: 20px; animation: fadeOverlay 0.2s ease;
  }
  @keyframes fadeOverlay { from { opacity:0; } to { opacity:1; } }
  .modal {
    background: var(--bg2); border: 1px solid var(--border); border-radius: 18px;
    padding: 28px; width: 100%; max-width: 520px;
    box-shadow: 0 25px 80px rgba(0,0,0,0.7), var(--glow);
    animation: slideUp 0.25s ease;
    max-height: 90vh; overflow-y: auto;
  }
  @keyframes slideUp { from { transform: translateY(20px); opacity:0; } to { transform: translateY(0); opacity:1; } }
  .modal-lg { max-width: 700px; }
  .modal-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 22px; }
  .modal-title { font-size: 18px; font-weight: 700; }
  .modal-body { margin-bottom: 20px; }
  .modal-footer { display: flex; justify-content: flex-end; gap: 10px; }

  /* FORMS */
  .form-group { margin-bottom: 16px; }
  .form-label { font-size: 12px; font-weight: 600; color: var(--text2); margin-bottom: 6px; display: block; letter-spacing: 0.3px; }
  .form-input {
    width: 100%; background: var(--bg3); border: 1px solid var(--border);
    border-radius: var(--r2); padding: 10px 14px; color: var(--text);
    font-size: 13.5px; font-family: 'Outfit', sans-serif; outline: none; transition: var(--trans);
  }
  .form-input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(108,99,255,0.15); }
  .form-select { width: 100%; background: var(--bg3); border: 1px solid var(--border); border-radius: var(--r2); padding: 10px 14px; color: var(--text); font-size: 13.5px; font-family: 'Outfit', sans-serif; outline: none; appearance: none; cursor: pointer; }

  /* UPLOAD ZONE */
  .upload-zone {
    border: 2px dashed var(--border); border-radius: var(--r); padding: 40px;
    text-align: center; transition: var(--trans); cursor: pointer; margin-bottom: 16px;
    background: var(--bg3);
  }
  .upload-zone.drag { border-color: var(--accent); background: rgba(108,99,255,0.08); }
  .upload-zone:hover { border-color: var(--accent2); }
  .upload-icon { margin: 0 auto 12px; display: flex; justify-content: center; }
  .upload-title { font-size: 15px; font-weight: 600; margin-bottom: 6px; }
  .upload-sub { font-size: 12px; color: var(--text3); }

  /* LIGHTBOX */
  .lightbox {
    position: fixed; inset: 0; background: rgba(0,0,0,0.96);
    display: flex; flex-direction: column; z-index: 2000;
    animation: fadeOverlay 0.2s ease;
  }
  .lightbox-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 16px 24px; border-bottom: 1px solid rgba(255,255,255,0.05);
  }
  .lightbox-body {
    flex: 1; display: flex; align-items: center; justify-content: center;
    padding: 20px; overflow: hidden; position: relative;
  }
  .lightbox-body img { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 8px; }
  .lightbox-info { width: 280px; border-left: 1px solid rgba(255,255,255,0.05); padding: 20px; overflow-y: auto; }
  .info-row { margin-bottom: 14px; }
  .info-key { font-size: 11px; color: var(--text3); margin-bottom: 3px; font-weight: 600; letter-spacing: 0.5px; text-transform: uppercase; }
  .info-val { font-size: 13px; font-weight: 500; word-break: break-all; }

  /* TAGS */
  .tag {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 3px 9px; border-radius: 20px; font-size: 11px; font-weight: 600;
  }
  .tag-photo { background: rgba(108,99,255,0.15); color: var(--accent); }
  .tag-doc { background: rgba(16,185,129,0.15); color: var(--green); }
  .tag-video { background: rgba(245,158,11,0.15); color: var(--gold); }
  .tag-other { background: rgba(156,163,200,0.15); color: var(--text3); }

  /* EMPTY STATE */
  .empty-state {
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    padding: 80px 40px; text-align: center; gap: 14px;
  }
  .empty-icon { opacity: 0.15; margin-bottom: 8px; }
  .empty-title { font-size: 18px; font-weight: 700; color: var(--text2); }
  .empty-sub { font-size: 13px; color: var(--text3); max-width: 300px; line-height: 1.6; }

  /* SELECTION BAR */
  .selection-bar {
    position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
    background: var(--bg2); border: 1px solid var(--border); border-radius: 16px;
    padding: 12px 20px; display: flex; align-items: center; gap: 14px;
    box-shadow: 0 8px 40px rgba(0,0,0,0.6), var(--glow); z-index: 500;
    animation: slideUp 0.25s ease;
  }
  .sel-count { font-size: 13px; font-weight: 700; color: var(--accent); white-space: nowrap; }

  /* TOAST */
  .toast-wrap { position: fixed; bottom: 80px; right: 24px; z-index: 3000; display: flex; flex-direction: column; gap: 8px; pointer-events: none; }
  .toast {
    background: var(--bg2); border: 1px solid var(--border); border-radius: 12px;
    padding: 12px 18px; font-size: 13px; font-weight: 500;
    box-shadow: 0 8px 30px rgba(0,0,0,0.5);
    display: flex; align-items: center; gap: 10px;
    animation: toastIn 0.3s ease; min-width: 220px;
    pointer-events: all;
  }
  @keyframes toastIn { from { transform: translateX(30px); opacity:0; } to { transform: translateX(0); opacity:1; } }
  .toast.success { border-color: rgba(16,185,129,0.4); }
  .toast.error { border-color: rgba(239,68,68,0.4); }
  .toast.info { border-color: rgba(108,99,255,0.4); }
  .toast-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
  .toast.success .toast-dot { background: var(--green); }
  .toast.error .toast-dot { background: var(--red); }
  .toast.info .toast-dot { background: var(--accent); }

  /* PROGRESS */
  .progress-bar { height: 4px; background: var(--bg4); border-radius: 10px; overflow: hidden; margin: 8px 0; }
  .progress-fill { height: 100%; background: linear-gradient(90deg, var(--accent), var(--accent2)); transition: width 0.3s ease; border-radius: 10px; }

  /* CONTEXT MENU */
  .context-menu {
    position: fixed; background: var(--bg2); border: 1px solid var(--border);
    border-radius: 12px; padding: 6px; z-index: 2000;
    box-shadow: 0 8px 30px rgba(0,0,0,0.5); min-width: 180px;
    animation: fadeIn 0.15s ease;
  }
  .ctx-item {
    display: flex; align-items: center; gap: 10px;
    padding: 8px 12px; border-radius: 8px; cursor: pointer;
    font-size: 13px; font-weight: 500; color: var(--text2); transition: var(--trans);
  }
  .ctx-item:hover { background: var(--bg3); color: var(--text); }
  .ctx-item.danger { color: var(--red); }
  .ctx-item.danger:hover { background: rgba(239,68,68,0.1); }
  .ctx-sep { height: 1px; background: var(--border); margin: 4px 0; }

  /* TABS */
  .tabs { display: flex; gap: 4px; padding: 4px; background: var(--bg3); border-radius: 12px; margin-bottom: 18px; }
  .tab { flex: 1; padding: 8px; border-radius: 9px; text-align: center; font-size: 12.5px; font-weight: 600; cursor: pointer; transition: var(--trans); color: var(--text3); }
  .tab.active { background: var(--bg2); color: var(--text); box-shadow: 0 2px 8px rgba(0,0,0,0.3); }

  /* GOOGLE IMPORT */
  .g-import-step {
    background: var(--bg3); border: 1px solid var(--border); border-radius: 12px;
    padding: 16px; margin-bottom: 12px; display: flex; align-items: flex-start; gap: 14px;
  }
  .g-step-num {
    width: 28px; height: 28px; border-radius: 50%; flex-shrink: 0;
    background: linear-gradient(135deg, var(--accent), var(--accent2));
    display: flex; align-items: center; justify-content: center;
    font-size: 12px; font-weight: 800; margin-top: 2px;
  }
  .g-step-title { font-size: 13px; font-weight: 600; margin-bottom: 4px; }
  .g-step-desc { font-size: 12px; color: var(--text3); line-height: 1.6; }
  code { background: var(--bg4); padding: 2px 6px; border-radius: 5px; font-family: 'Space Mono', monospace; font-size: 11px; color: var(--accent3); }

  /* RESPONSIVE TWEAKS */
  @media (max-width: 768px) {
    .sidebar { width: 200px; min-width: 200px; }
    .lightbox-info { display: none; }
    .photos-grid { grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); }
  }
`;

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function MeroPhotoApp() {
  // State
  const [view, setView] = useState("home"); // home|folders|folder-detail|trash|favorites|documents|backup|settings
  const [files, setFiles] = useState([]);
  const [folders, setFolders] = useState([]);
  const [trash, setTrash] = useState([]);
  const [accounts, setAccounts] = useState([
    { id: "acc1", name: "मेरो खाता", email: "mero@gmail.com", color: "#6c63ff", active: true }
  ]);
  const [activeAccount, setActiveAccount] = useState("acc1");
  const [selected, setSelected] = useState([]);
  const [viewMode, setViewMode] = useState("grid"); // grid|list|large
  const [filterType, setFilterType] = useState("all");
  const [searchQ, setSearchQ] = useState("");
  const [lightbox, setLightbox] = useState(null);
  const [modal, setModal] = useState(null); // null | 'upload' | 'new-folder' | 'rename' | 'move' | 'add-account' | 'import' | 'backup' | 'help'
  const [renameTarget, setRenameTarget] = useState(null);
  const [renameVal, setRenameVal] = useState("");
  const [activeFolderID, setActiveFolderID] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [contextMenu, setContextMenu] = useState(null);
  const [sortBy, setSortBy] = useState("date-desc");
  const [newFolderName, setNewFolderName] = useState("");
  const [newAccountForm, setNewAccountForm] = useState({ name: "", email: "" });
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [isDrag, setIsDrag] = useState(false);
  const [backupData, setBackupData] = useState(null);
  const [moveTarget, setMoveTarget] = useState(null);
  const [moveFolderID, setMoveFolderID] = useState("");
  const fileInputRef = useRef();

  // Load from storage
  useEffect(() => {
    (async () => {
      const f = await loadData("mp:files", []);
      const fl = await loadData("mp:folders", []);
      const tr = await loadData("mp:trash", []);
      const ac = await loadData("mp:accounts", accounts);
      setFiles(f); setFolders(fl); setTrash(tr); setAccounts(ac);
    })();
  }, []);

  // Save on change
  useEffect(() => { saveData("mp:files", files); }, [files]);
  useEffect(() => { saveData("mp:folders", folders); }, [folders]);
  useEffect(() => { saveData("mp:trash", trash); }, [trash]);
  useEffect(() => { saveData("mp:accounts", accounts); }, [accounts]);

  // Toast helper
  const toast = useCallback((msg, type = "success") => {
    const id = uid();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  }, []);

  // Close context on click
  useEffect(() => {
    const h = () => setContextMenu(null);
    window.addEventListener("click", h);
    return () => window.removeEventListener("click", h);
  }, []);

  // ─── FILE OPERATIONS ─────────────────────────────────────────────────────
  const addFiles = async (rawFiles) => {
    const newOnes = [];
    for (const f of Array.from(rawFiles)) {
      const base64 = await fileToBase64(f);
      newOnes.push({
        id: uid(), name: f.name, size: f.size, mime: f.type,
        type: getFileType(f.name, f.type), data: base64,
        createdAt: Date.now(), updatedAt: Date.now(),
        accountId: activeAccount, folderId: null,
        favorite: false, tags: [],
      });
    }
    setFiles(prev => [...prev, ...newOnes]);
    toast(`${newOnes.length} फाइल अपलोड भयो!`);
    setModal(null);
  };

  const deleteFile = (id) => {
    const f = files.find(x => x.id === id);
    if (!f) return;
    setTrash(prev => [...prev, { ...f, deletedAt: Date.now() }]);
    setFiles(prev => prev.filter(x => x.id !== id));
    toast("ट्र्याशमा सारियो", "info");
  };

  const deleteSelected = () => {
    const toMove = files.filter(x => selected.includes(x.id));
    setTrash(prev => [...prev, ...toMove.map(f => ({ ...f, deletedAt: Date.now() }))]);
    setFiles(prev => prev.filter(x => !selected.includes(x.id)));
    toast(`${toMove.length} फाइल ट्र्याशमा सारियो`, "info");
    setSelected([]);
  };

  const restoreFromTrash = (id) => {
    const f = trash.find(x => x.id === id);
    if (!f) return;
    const { deletedAt, ...rest } = f;
    setFiles(prev => [...prev, rest]);
    setTrash(prev => prev.filter(x => x.id !== id));
    toast("रिस्टोर भयो!");
  };

  const permanentDelete = (id) => {
    setTrash(prev => prev.filter(x => x.id !== id));
    toast("स्थायी रूपमा मेटाइयो", "error");
  };

  const emptyTrash = () => {
    setTrash([]);
    toast("ट्र्याश खाली भयो", "error");
  };

  const toggleFavorite = (id) => {
    setFiles(prev => prev.map(f => f.id === id ? { ...f, favorite: !f.favorite } : f));
  };

  const renameFile = (id, name) => {
    setFiles(prev => prev.map(f => f.id === id ? { ...f, name, updatedAt: Date.now() } : f));
    toast("नाम परिवर्तन भयो!");
    setModal(null);
  };

  const moveFile = (fileId, folderId) => {
    setFiles(prev => prev.map(f => f.id === fileId ? { ...f, folderId: folderId || null } : f));
    toast("सारियो!");
    setModal(null);
  };

  const moveSelected = (folderId) => {
    setFiles(prev => prev.map(f => selected.includes(f.id) ? { ...f, folderId: folderId || null } : f));
    toast(`${selected.length} फाइल सारियो!`);
    setSelected([]);
    setModal(null);
  };

  // ─── FOLDER OPERATIONS ───────────────────────────────────────────────────
  const createFolder = () => {
    if (!newFolderName.trim()) return;
    const f = { id: uid(), name: newFolderName.trim(), createdAt: Date.now(), color: "#6c63ff" };
    setFolders(prev => [...prev, f]);
    setNewFolderName("");
    toast(`"${f.name}" फोल्डर बनाइयो!`);
    setModal(null);
  };

  const deleteFolder = (id) => {
    setFiles(prev => prev.map(f => f.folderId === id ? { ...f, folderId: null } : f));
    setFolders(prev => prev.filter(f => f.id !== id));
    toast("फोल्डर मेटाइयो", "info");
  };

  // ─── ACCOUNT OPERATIONS ──────────────────────────────────────────────────
  const addAccount = () => {
    if (!newAccountForm.email.trim()) return;
    const colors = ["#6c63ff","#a855f7","#06b6d4","#f59e0b","#ef4444","#10b981"];
    const c = { id: uid(), name: newAccountForm.name || newAccountForm.email.split("@")[0], email: newAccountForm.email, color: colors[accounts.length % colors.length], active: false };
    setAccounts(prev => [...prev, c]);
    setNewAccountForm({ name: "", email: "" });
    toast(`${c.email} थपियो!`);
    setModal(null);
  };

  const removeAccount = (id) => {
    if (accounts.length <= 1) return toast("कम्तीमा एउटा खाता चाहिन्छ", "error");
    setAccounts(prev => prev.filter(a => a.id !== id));
    if (activeAccount === id) setActiveAccount(accounts[0].id);
    toast("खाता हटाइयो", "info");
  };

  // ─── IMPORT SIMULATION ───────────────────────────────────────────────────
  const startImport = () => {
    setImporting(true);
    setImportProgress(0);
    const interval = setInterval(() => {
      setImportProgress(p => {
        if (p >= 100) {
          clearInterval(interval);
          setImporting(false);
          toast("Google Photos बाट आयात पूरा भयो! (Demo)");
          return 100;
        }
        return p + Math.random() * 15;
      });
    }, 300);
  };

  // ─── BACKUP / RESTORE ────────────────────────────────────────────────────
  const createBackup = () => {
    const data = { files, folders, trash, accounts, timestamp: Date.now(), version: "1.0" };
    const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `mero-photo-backup-${Date.now()}.json`; a.click();
    URL.revokeObjectURL(url);
    toast("ब्याकअप डाउनलोड भयो!");
  };

  const restoreBackup = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        if (data.files) setFiles(data.files);
        if (data.folders) setFolders(data.folders);
        if (data.trash) setTrash(data.trash);
        if (data.accounts) setAccounts(data.accounts);
        toast("ब्याकअप रिस्टोर भयो!");
        setModal(null);
      } catch { toast("ब्याकअप फाइल अमान्य छ", "error"); }
    };
    r.readAsText(f);
  };

  // ─── FILTERED FILES ───────────────────────────────────────────────────────
  const filteredFiles = files
    .filter(f => f.accountId === activeAccount)
    .filter(f => view === "folder-detail" ? f.folderId === activeFolderID : f.folderId === null || view !== "home")
    .filter(f => {
      if (filterType === "all") return true;
      if (filterType === "favorites") return f.favorite;
      return f.type === filterType;
    })
    .filter(f => {
      if (!searchQ) return true;
      return f.name.toLowerCase().includes(searchQ.toLowerCase());
    })
    .sort((a, b) => {
      if (sortBy === "date-desc") return b.createdAt - a.createdAt;
      if (sortBy === "date-asc") return a.createdAt - b.createdAt;
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "size") return b.size - a.size;
      return 0;
    });

  const viewFiles = view === "home" ? filteredFiles.filter(f => f.folderId === null)
    : view === "folder-detail" ? filteredFiles
    : view === "favorites" ? files.filter(f => f.favorite && f.accountId === activeAccount)
    : view === "documents" ? files.filter(f => f.type === "document" && f.accountId === activeAccount)
    : filteredFiles;

  const finalFiles = viewFiles.filter(f => {
    if (!searchQ) return true;
    return f.name.toLowerCase().includes(searchQ.toLowerCase());
  });

  const totalSize = files.reduce((acc, f) => acc + (f.size || 0), 0);
  const storageUsedPct = Math.min((totalSize / (5 * 1024 * 1024 * 1024)) * 100, 100);

  const activeAcc = accounts.find(a => a.id === activeAccount);
  const activeFolder = folders.find(f => f.id === activeFolderID);

  // ─── CONTEXT MENU ─────────────────────────────────────────────────────────
  const showContextMenu = (e, file) => {
    e.preventDefault(); e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY, file });
  };

  const toggleSelect = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  // ─── DRAG DROP ────────────────────────────────────────────────────────────
  const handleDrop = async (e) => {
    e.preventDefault(); setIsDrag(false);
    if (e.dataTransfer.files.length) await addFiles(e.dataTransfer.files);
  };

  // ─── RENDER HELPERS ───────────────────────────────────────────────────────
  const renderFileCard = (f) => {
    const isImg = f.type === "photo" || f.type === "video";
    if (viewMode === "list") return (
      <div key={f.id} className={`list-card ${selected.includes(f.id) ? "selected" : ""}`}
        onClick={() => isImg ? setLightbox(f) : toggleSelect(f.id)}
        onContextMenu={e => showContextMenu(e, f)}>
        <div className="list-thumb">
          {isImg ? <img src={f.data} alt={f.name} /> : <Icon d={f.type === "document" ? Icons.doc : Icons.photo} size={22} color="var(--text3)" />}
        </div>
        <div className="list-info">
          <div className="list-name">{f.name}</div>
          <div className="list-meta">
            <span className={`tag tag-${f.type}`}>{f.type === "photo" ? "📷 फोटो" : f.type === "document" ? "📄 डकुमेन्ट" : f.type === "video" ? "🎬 भिडियो" : "📁 अन्य"}</span>
            <span>{formatSize(f.size)}</span>
            <span>{formatDate(f.createdAt)}</span>
          </div>
        </div>
        <div className="list-actions">
          <div className="icon-btn" onClick={e => { e.stopPropagation(); toggleFavorite(f.id); }}>
            <Icon d={Icons.heart} size={14} color={f.favorite ? "#ef4444" : "currentColor"} />
          </div>
          <div className="icon-btn" onClick={e => { e.stopPropagation(); setRenameTarget(f); setRenameVal(f.name); setModal("rename"); }}>
            <Icon d={Icons.rename} size={14} />
          </div>
          <div className="icon-btn" onClick={e => { e.stopPropagation(); deleteFile(f.id); }}>
            <Icon d={Icons.trash} size={14} color="var(--red)" />
          </div>
        </div>
      </div>
    );
    return (
      <div key={f.id} className={`photo-card ${selected.includes(f.id) ? "selected" : ""} ${f.favorite ? "fav" : ""}`}
        onClick={() => { if (selected.length > 0) toggleSelect(f.id); else if (isImg) setLightbox(f); else toggleSelect(f.id); }}
        onContextMenu={e => showContextMenu(e, f)}>
        <div className="photo-thumb">
          {isImg ? <img src={f.data} alt={f.name} loading="lazy" /> : (
            <div className="type-icon">
              <Icon d={f.type === "document" ? Icons.doc : Icons.photo} size={40} />
            </div>
          )}
          <div className="photo-select" onClick={e => { e.stopPropagation(); toggleSelect(f.id); }}>
            {selected.includes(f.id) && <Icon d={Icons.check} size={12} color="white" />}
          </div>
          <div className="photo-fav" onClick={e => { e.stopPropagation(); toggleFavorite(f.id); }}>
            <Icon d={Icons.heart} size={14} color={f.favorite ? "#ef4444" : "white"} />
          </div>
        </div>
        <div className="photo-info">
          <div className="photo-name">{f.name}</div>
          <div className="photo-meta">
            <span>{formatSize(f.size)}</span>
            <span>{formatDate(f.createdAt)}</span>
          </div>
        </div>
      </div>
    );
  };

  // ─── VIEWS ────────────────────────────────────────────────────────────────
  const renderContent = () => {
    if (view === "trash") return (
      <div>
        <div className="section-header">
          <div className="section-title">🗑️ ट्र्याश</div>
          {trash.length > 0 && <button className="btn btn-danger" onClick={emptyTrash}><Icon d={Icons.trash} size={14} />सबै स्थायी मेटाउनुस्</button>}
        </div>
        {trash.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><Icon d={Icons.trash} size={80} /></div>
            <div className="empty-title">ट्र्याश खाली छ</div>
            <div className="empty-sub">मेटाएका फाइलहरू यहाँ देखिन्छन्</div>
          </div>
        ) : (
          <div className={`photos-grid ${viewMode === "list" ? "list-view" : ""}`}>
            {trash.map(f => (
              <div key={f.id} className={`photo-card`} style={{ position: "relative" }}>
                <div className="photo-thumb">
                  {(f.type === "photo" || f.type === "video") ? <img src={f.data} alt={f.name} loading="lazy" /> : (
                    <Icon d={Icons.doc} size={40} color="var(--text3)" />
                  )}
                </div>
                <div className="photo-info">
                  <div className="photo-name">{f.name}</div>
                  <div className="photo-meta"><span>{formatDate(f.deletedAt)}</span></div>
                </div>
                <div style={{ display: "flex", gap: 6, padding: "0 10px 10px", justifyContent: "space-between" }}>
                  <button className="btn btn-green" style={{ flex: 1, padding: "6px 10px", fontSize: 11 }} onClick={() => restoreFromTrash(f.id)}>
                    <Icon d={Icons.restore} size={12} />रिस्टोर
                  </button>
                  <button className="btn btn-danger" style={{ flex: 1, padding: "6px 10px", fontSize: 11 }} onClick={() => permanentDelete(f.id)}>
                    <Icon d={Icons.trash} size={12} />मेटाउनुस्
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );

    if (view === "backup") return (
      <div>
        <div className="section-header">
          <div className="section-title">💾 ब्याकअप र रिस्टोर</div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 16, padding: 24 }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>💾</div>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>ब्याकअप सिर्जना गर्नुस्</div>
            <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 16, lineHeight: 1.6 }}>
              सबै फोटो, फोल्डर र सेटिङ एउटै JSON फाइलमा डाउनलोड गर्नुस्। कुनै पनि समयमा रिस्टोर गर्न सकिन्छ।
            </div>
            <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 16 }}>
              📁 फाइल: {files.length} • 🗑️ ट्र्याश: {trash.length} • 📂 फोल्डर: {folders.length}
            </div>
            <button className="btn btn-primary" onClick={createBackup}>
              <Icon d={Icons.download} size={14} />ब्याकअप डाउनलोड गर्नुस्
            </button>
          </div>
          <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 16, padding: 24 }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>♻️</div>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>ब्याकअप रिस्टोर गर्नुस्</div>
            <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 16, lineHeight: 1.6 }}>
              पहिले सेभ गरेको ब्याकअप फाइल अपलोड गरेर सबै डेटा रिस्टोर गर्नुस्।
            </div>
            <label className="btn btn-ghost" style={{ cursor: "pointer" }}>
              <Icon d={Icons.upload} size={14} />ब्याकअप फाइल छान्नुस्
              <input type="file" accept=".json" style={{ display: "none" }} onChange={restoreBackup} />
            </label>
          </div>
        </div>
        <div style={{ background: "var(--bg3)", border: "1px solid rgba(245,158,11,0.3)", borderRadius: 16, padding: 20, marginTop: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--gold)", marginBottom: 8 }}>⚠️ महत्त्वपूर्ण सूचना</div>
          <div style={{ fontSize: 12, color: "var(--text3)", lineHeight: 1.7 }}>
            ब्याकअपमा Base64 फर्म्याटमा फोटो सेभ हुन्छन् - Google संग कुनै लिङ्क नभई। रिस्टोर गर्दा अवस्थित डेटालाई प्रतिस्थापन गर्छ। नियमित ब्याकअप राख्नु उत्तम हुन्छ।
          </div>
        </div>
      </div>
    );

    if (view === "settings") return renderSettings();

    if (view === "folders") return (
      <div>
        <div className="section-header">
          <div className="section-title">📂 मेरा फोल्डरहरू</div>
          <button className="btn btn-primary" onClick={() => setModal("new-folder")}>
            <Icon d={Icons.plus} size={14} />नयाँ फोल्डर
          </button>
        </div>
        {folders.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><Icon d={Icons.folder} size={80} /></div>
            <div className="empty-title">कुनै फोल्डर छैन</div>
            <div className="empty-sub">नयाँ फोल्डर बनाउन माथिको बटन थिच्नुस्</div>
          </div>
        ) : (
          <div className="photos-grid">
            {folders.map(folder => {
              const folderFiles = files.filter(f => f.folderId === folder.id && f.accountId === activeAccount);
              return (
                <div key={folder.id} className="folder-card" onClick={() => { setActiveFolderID(folder.id); setView("folder-detail"); }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div className="folder-icon-wrap"><Icon d={Icons.folder} size={22} color="white" /></div>
                    <div className="icon-btn" onClick={e => { e.stopPropagation(); deleteFolder(folder.id); }}><Icon d={Icons.trash} size={14} color="var(--red)" /></div>
                  </div>
                  <div>
                    <div className="folder-name">{folder.name}</div>
                    <div className="folder-count">{folderFiles.length} फाइल</div>
                  </div>
                  {folderFiles.length > 0 && (
                    <div className="folder-previews">
                      {folderFiles.slice(0, 4).filter(f => f.type === "photo").map(f => (
                        <div key={f.id} className="folder-preview"><img src={f.data} alt="" /></div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );

    // HOME / FOLDER DETAIL / FAVORITES / DOCUMENTS
    const title = view === "folder-detail" ? `📂 ${activeFolder?.name || "फोल्डर"}`
      : view === "favorites" ? "❤️ मनपर्ने फोटोहरू"
      : view === "documents" ? "📄 डकुमेन्टहरू"
      : "🏠 सबै फाइलहरू";

    return (
      <div onDrop={handleDrop} onDragOver={e => { e.preventDefault(); setIsDrag(true); }} onDragLeave={() => setIsDrag(false)}>
        <div className="section-header">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {view === "folder-detail" && (
              <div className="icon-btn" onClick={() => setView("folders")}><Icon d="M19 12H5 M12 19l-7-7 7-7" size={16} /></div>
            )}
            <div className="section-title">{title}</div>
            <div className="section-count">{finalFiles.length} वटा</div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <select className="form-select" style={{ width: "auto", padding: "6px 10px", fontSize: 12 }} value={sortBy} onChange={e => setSortBy(e.target.value)}>
              <option value="date-desc">नयाँ पहिले</option>
              <option value="date-asc">पुरानो पहिले</option>
              <option value="name">नामबाट</option>
              <option value="size">साइजबाट</option>
            </select>
          </div>
        </div>

        {isDrag && (
          <div style={{ border: "2px dashed var(--accent)", borderRadius: 16, padding: 30, textAlign: "center", marginBottom: 16, background: "rgba(108,99,255,0.05)", color: "var(--accent)", fontWeight: 600 }}>
            📂 फाइलहरू यहाँ छोड्नुस्
          </div>
        )}

        {finalFiles.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><Icon d={Icons.photo} size={80} /></div>
            <div className="empty-title">कुनै फाइल छैन</div>
            <div className="empty-sub">अपलोड बटन थिचेर वा फाइल ड्र्याग गरेर थप्नुस्</div>
            <button className="btn btn-primary" onClick={() => setModal("upload")}>
              <Icon d={Icons.upload} size={14} />फाइल अपलोड गर्नुस्
            </button>
          </div>
        ) : (
          <div className={`photos-grid ${viewMode === "list" ? "list-view" : viewMode === "large" ? "large" : ""}`}>
            {finalFiles.map(renderFileCard)}
          </div>
        )}
      </div>
    );
  };

  const renderSettings = () => (
    <div>
      <div className="section-header"><div className="section-title">⚙️ सेटिङ र खाताहरू</div></div>
      <div style={{ display: "grid", gap: 16 }}>
        <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 16, padding: 20 }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>👤 जोडिएका Google खाताहरू</div>
          {accounts.map(acc => (
            <div key={acc.id} className={`account-chip ${activeAccount === acc.id ? "active" : ""}`} style={{ marginBottom: 8 }}
              onClick={() => setActiveAccount(acc.id)}>
              <div className="account-avatar" style={{ background: acc.color + "33", color: acc.color }}>
                {acc.name.charAt(0).toUpperCase()}
              </div>
              <div className="account-info">
                <div className="account-name">{acc.name}</div>
                <div className="account-email">{acc.email}</div>
              </div>
              {activeAccount === acc.id && <div className="account-dot" />}
              <div className="icon-btn" style={{ width: 26, height: 26 }} onClick={e => { e.stopPropagation(); removeAccount(acc.id); }}>
                <Icon d={Icons.close} size={12} color="var(--red)" />
              </div>
            </div>
          ))}
          <button className="btn btn-ghost" style={{ marginTop: 8, width: "100%", justifyContent: "center" }} onClick={() => setModal("add-account")}>
            <Icon d={Icons.plus} size={14} />नयाँ खाता थप्नुस्
          </button>
        </div>
        <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 16, padding: 20 }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>📊 भण्डारण जानकारी</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
            {[["📷 फोटो", files.filter(f=>f.type==="photo").length],["📄 डकुमेन्ट", files.filter(f=>f.type==="document").length],["🗑️ ट्र्याश", trash.length]].map(([l,v]) => (
              <div key={l} style={{ background: "var(--bg4)", borderRadius: 10, padding: "14px 16px", textAlign: "center" }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: "var(--accent)" }}>{v}</div>
                <div style={{ fontSize: 11, color: "var(--text3)" }}>{l}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 14, fontSize: 12, color: "var(--text3)" }}>
            प्रयोग भएको: {formatSize(totalSize)} / 5 GB
          </div>
          <div className="progress-bar" style={{ marginTop: 6 }}>
            <div className="progress-fill" style={{ width: `${storageUsedPct}%` }} />
          </div>
        </div>
      </div>
    </div>
  );

  // ─── MODALS ───────────────────────────────────────────────────────────────
  const renderModal = () => {
    if (!modal) return null;

    if (modal === "upload") return (
      <div className="modal-overlay" onClick={() => setModal(null)}>
        <div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title">📤 फाइल अपलोड गर्नुस्</div>
            <div className="icon-btn" onClick={() => setModal(null)}><Icon d={Icons.close} size={16} /></div>
          </div>
          <div className="modal-body">
            <label>
              <div className="upload-zone">
                <div className="upload-icon"><Icon d={Icons.upload} size={40} color="var(--accent)" /></div>
                <div className="upload-title">फाइल ड्र्याग र ड्रप गर्नुस्</div>
                <div className="upload-sub">वा छान्नका लागि यहाँ क्लिक गर्नुस्</div>
                <div style={{ marginTop: 12, fontSize: 11, color: "var(--text3)" }}>JPG, PNG, PDF, DOC, MP4 र थप</div>
              </div>
              <input type="file" multiple style={{ display: "none" }} onChange={e => addFiles(e.target.files)} ref={fileInputRef} />
            </label>
            <div style={{ textAlign: "center", color: "var(--text3)", fontSize: 12 }}>— वा —</div>
            <button className="btn btn-primary" style={{ width: "100%", justifyContent: "center", marginTop: 12 }}
              onClick={() => fileInputRef.current?.click()}>
              <Icon d={Icons.folder} size={14} />फाइलब्राउजर खोल्नुस्
            </button>
          </div>
        </div>
      </div>
    );

    if (modal === "new-folder") return (
      <div className="modal-overlay" onClick={() => setModal(null)}>
        <div className="modal" style={{ maxWidth: 380 }} onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title">📂 नयाँ फोल्डर</div>
            <div className="icon-btn" onClick={() => setModal(null)}><Icon d={Icons.close} size={16} /></div>
          </div>
          <div className="form-group">
            <label className="form-label">फोल्डरको नाम</label>
            <input className="form-input" placeholder="जस्तै: परिवारका फोटो" value={newFolderName}
              onChange={e => setNewFolderName(e.target.value)}
              onKeyDown={e => e.key === "Enter" && createFolder()} autoFocus />
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={() => setModal(null)}>रद्द</button>
            <button className="btn btn-primary" onClick={createFolder}><Icon d={Icons.check} size={14} />बनाउनुस्</button>
          </div>
        </div>
      </div>
    );

    if (modal === "rename" && renameTarget) return (
      <div className="modal-overlay" onClick={() => setModal(null)}>
        <div className="modal" style={{ maxWidth: 380 }} onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title">✏️ नाम परिवर्तन</div>
            <div className="icon-btn" onClick={() => setModal(null)}><Icon d={Icons.close} size={16} /></div>
          </div>
          <div className="form-group">
            <label className="form-label">नयाँ नाम</label>
            <input className="form-input" value={renameVal} onChange={e => setRenameVal(e.target.value)}
              onKeyDown={e => e.key === "Enter" && renameFile(renameTarget.id, renameVal)} autoFocus />
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={() => setModal(null)}>रद्द</button>
            <button className="btn btn-primary" onClick={() => renameFile(renameTarget.id, renameVal)}><Icon d={Icons.check} size={14} />सेभ</button>
          </div>
        </div>
      </div>
    );

    if (modal === "move") return (
      <div className="modal-overlay" onClick={() => setModal(null)}>
        <div className="modal" style={{ maxWidth: 380 }} onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title">📦 फोल्डरमा सार्नुस्</div>
            <div className="icon-btn" onClick={() => setModal(null)}><Icon d={Icons.close} size={16} /></div>
          </div>
          <div className="form-group">
            <label className="form-label">फोल्डर छान्नुस्</label>
            <select className="form-select" value={moveFolderID} onChange={e => setMoveFolderID(e.target.value)}>
              <option value="">— मुख्य स्थान —</option>
              {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={() => setModal(null)}>रद्द</button>
            <button className="btn btn-primary" onClick={() => {
              if (moveTarget) moveFile(moveTarget.id, moveFolderID);
              else moveSelected(moveFolderID);
            }}><Icon d={Icons.check} size={14} />सार्नुस्</button>
          </div>
        </div>
      </div>
    );

    if (modal === "add-account") return (
      <div className="modal-overlay" onClick={() => setModal(null)}>
        <div className="modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title">➕ Gmail खाता थप्नुस्</div>
            <div className="icon-btn" onClick={() => setModal(null)}><Icon d={Icons.close} size={16} /></div>
          </div>
          <div className="form-group">
            <label className="form-label">नाम</label>
            <input className="form-input" placeholder="आफ्नो नाम" value={newAccountForm.name}
              onChange={e => setNewAccountForm(p => ({ ...p, name: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Gmail ठेगाना</label>
            <input className="form-input" placeholder="example@gmail.com" value={newAccountForm.email}
              onChange={e => setNewAccountForm(p => ({ ...p, email: e.target.value }))} autoFocus />
          </div>
          <div style={{ background: "var(--bg3)", borderRadius: 10, padding: 12, fontSize: 12, color: "var(--text3)", marginBottom: 16, lineHeight: 1.6 }}>
            💡 वास्तविक Google Photos आयातका लागि तलको "Google Photos आयात" विकल्प प्रयोग गर्नुस्
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={() => setModal(null)}>रद्द</button>
            <button className="btn btn-primary" onClick={addAccount}><Icon d={Icons.check} size={14} />थप्नुस्</button>
          </div>
        </div>
      </div>
    );

    if (modal === "import") return (
      <div className="modal-overlay" onClick={() => setModal(null)}>
        <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title">🔄 Google Photos बाट आयात</div>
            <div className="icon-btn" onClick={() => setModal(null)}><Icon d={Icons.close} size={16} /></div>
          </div>
          <div className="tabs">
            {["स्वचालित API", "Google Takeout", "म्यानुअल"].map((t,i) => (
              <div key={t} className={`tab ${i===0?"active":""}`}>{t}</div>
            ))}
          </div>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--accent)", marginBottom: 14 }}>
            Google Photos API मार्फत स्वचालित आयात
          </div>
          {[
            ["Google Cloud Console खोल्नुस्", "console.cloud.google.com मा जानुस् र नयाँ project बनाउनुस्। त्यसपछि Photos Library API enable गर्नुस्।"],
            ["OAuth Credentials बनाउनुस्", "APIs & Services > Credentials मा OAuth 2.0 Client ID बनाउनुस्। Application type: Web Application रोज्नुस्।"],
            ["App मा Client ID राख्नुस्", "Settings > Google Integration मा आफ्नो Client ID र Client Secret राख्नुस्।"],
            ["प्राधिकरण दिनुस्", "\"Google मा लगइन\" बटन थिचेर आफ्नो Google खाता जोड्नुस्।"],
            ["आयात सुरु गर्नुस्", "\"सबै फोटो आयात गर्नुस्\" बटन थिचेर एक क्लिकमा सबै फोटो आफ्नो साइटमा सेभ गर्नुस्।"],
          ].map(([title, desc], i) => (
            <div key={i} className="g-import-step">
              <div className="g-step-num">{i+1}</div>
              <div>
                <div className="g-step-title">{title}</div>
                <div className="g-step-desc">{desc}</div>
              </div>
            </div>
          ))}
          {importing ? (
            <div style={{ background: "var(--bg3)", borderRadius: 12, padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: 12 }}>
                <span>आयात हुँदैछ...</span>
                <span style={{ color: "var(--accent)" }}>{Math.round(Math.min(importProgress, 100))}%</span>
              </div>
              <div className="progress-bar"><div className="progress-fill" style={{ width: `${Math.min(importProgress, 100)}%` }} /></div>
            </div>
          ) : (
            <button className="btn btn-primary" style={{ width: "100%", justifyContent: "center", marginTop: 8 }} onClick={startImport}>
              <Icon d={Icons.import} size={14} />Demo आयात सुरु गर्नुस्
            </button>
          )}
        </div>
      </div>
    );

    if (modal === "help") return (
      <div className="modal-overlay" onClick={() => setModal(null)}>
        <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title">🚀 साइट डेप्लोय गाइड - Free!</div>
            <div className="icon-btn" onClick={() => setModal(null)}><Icon d={Icons.close} size={16} /></div>
          </div>
          <div style={{ display: "grid", gap: 12 }}>
            {[
              { num: "1", title: "Vercel (सबैभन्दा सजिलो - Free)", desc: "vercel.com मा जानुस् → Sign up with GitHub → New Project → यो code deploy गर्नुस्। आफ्नो custom domain पनि जोड्न सकिन्छ।" },
              { num: "2", title: "Netlify (Free)", desc: "netlify.com मा जानुस् → Add new site → HTML file drag & drop गर्नुस् → Deploy! 100GB bandwidth free मिल्छ।" },
              { num: "3", title: "GitHub Pages (Free, Forever)", desc: "github.com मा repository बनाउनुस् → index.html राख्नुस् → Settings > Pages > Source: main → Save! yourname.github.io/mero-photo मा खुल्छ।" },
              { num: "4", title: "Firebase Hosting (Google - Free)", desc: "firebase.google.com → New Project → Hosting → firebase deploy command चलाउनुस्। Google ko free tier: 10GB/महिना।" },
            ].map(step => (
              <div key={step.num} className="g-import-step">
                <div className="g-step-num">{step.num}</div>
                <div><div className="g-step-title">{step.title}</div><div className="g-step-desc">{step.desc}</div></div>
              </div>
            ))}
            <div style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.3)", borderRadius: 12, padding: 16, fontSize: 12, color: "var(--green)", lineHeight: 1.7 }}>
              ✅ <strong>सिफारिस:</strong> Vercel सबैभन्दा सजिलो छ। GitHub account बनाउनुस् → Vercel मा login गर्नुस् → एक क्लिकमा deploy!<br/>
              💡 Custom domain: Namecheap वा Cloudflare मा domain किन्नुस् र Vercel/Netlify मा connect गर्नुस्।
            </div>
          </div>
        </div>
      </div>
    );

    return null;
  };

  // ─── LIGHTBOX ─────────────────────────────────────────────────────────────
  const renderLightbox = () => {
    if (!lightbox) return null;
    const idx = files.findIndex(f => f.id === lightbox.id);
    const prev = idx > 0 ? files[idx - 1] : null;
    const next = idx < files.length - 1 ? files[idx + 1] : null;
    return (
      <div className="lightbox">
        <div className="lightbox-header">
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div className="icon-btn" onClick={() => setLightbox(null)}><Icon d={Icons.close} size={18} /></div>
            <div style={{ fontWeight: 600 }}>{lightbox.name}</div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <div className="icon-btn" onClick={() => toggleFavorite(lightbox.id)}>
              <Icon d={Icons.heart} size={16} color={lightbox.favorite ? "#ef4444" : "currentColor"} />
            </div>
            <a href={lightbox.data} download={lightbox.name}>
              <div className="icon-btn"><Icon d={Icons.download} size={16} /></div>
            </a>
            <div className="icon-btn" onClick={() => { setRenameTarget(lightbox); setRenameVal(lightbox.name); setModal("rename"); }}>
              <Icon d={Icons.rename} size={16} />
            </div>
            <div className="icon-btn" onClick={() => { deleteFile(lightbox.id); setLightbox(null); }}>
              <Icon d={Icons.trash} size={16} color="var(--red)" />
            </div>
          </div>
        </div>
        <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
          <div className="lightbox-body">
            {prev && <div className="icon-btn" style={{ position: "absolute", left: 16, zIndex: 10 }} onClick={() => setLightbox(prev)}><Icon d="M15 18l-6-6 6-6" size={20} /></div>}
            {(lightbox.type === "photo" || lightbox.type === "video") ? (
              <img src={lightbox.data} alt={lightbox.name} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", borderRadius: 8 }} />
            ) : (
              <div style={{ textAlign: "center", color: "var(--text3)" }}>
                <Icon d={Icons.doc} size={80} />
                <div style={{ marginTop: 14, fontSize: 15, fontWeight: 600 }}>{lightbox.name}</div>
                <a href={lightbox.data} download={lightbox.name}>
                  <button className="btn btn-primary" style={{ marginTop: 14 }}><Icon d={Icons.download} size={14} />डाउनलोड</button>
                </a>
              </div>
            )}
            {next && <div className="icon-btn" style={{ position: "absolute", right: 16, zIndex: 10 }} onClick={() => setLightbox(next)}><Icon d="M9 18l6-6-6-6" size={20} /></div>}
          </div>
          <div className="lightbox-info">
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 16, color: "var(--accent)" }}>📋 विवरण</div>
            {[
              ["नाम", lightbox.name],
              ["किसिम", lightbox.type],
              ["साइज", formatSize(lightbox.size)],
              ["मिति", formatDate(lightbox.createdAt)],
              ["खाता", accounts.find(a => a.id === lightbox.accountId)?.email || "—"],
            ].map(([k, v]) => (
              <div key={k} className="info-row">
                <div className="info-key">{k}</div>
                <div className="info-val">{v}</div>
              </div>
            ))}
            <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 8 }}>
              <button className="btn btn-ghost" style={{ justifyContent: "center" }} onClick={() => { setRenameTarget(lightbox); setRenameVal(lightbox.name); setModal("rename"); }}>
                <Icon d={Icons.rename} size={13} />नाम परिवर्तन
              </button>
              <button className="btn btn-ghost" style={{ justifyContent: "center" }} onClick={() => { setMoveTarget(lightbox); setModal("move"); }}>
                <Icon d={Icons.move} size={13} />फोल्डरमा सार्नुस्
              </button>
              <button className="btn btn-danger" style={{ justifyContent: "center" }} onClick={() => { deleteFile(lightbox.id); setLightbox(null); }}>
                <Icon d={Icons.trash} size={13} />ट्र्याशमा पठाउनुस्
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ─── NAV ITEMS ─────────────────────────────────────────────────────────────
  const navItems = [
    { id: "home", label: "सबै फाइल", icon: Icons.home },
    { id: "folders", label: "फोल्डरहरू", icon: Icons.folder },
    { id: "favorites", label: "मनपर्ने", icon: Icons.heart },
    { id: "documents", label: "डकुमेन्ट", icon: Icons.doc },
    { id: "trash", label: "ट्र्याश", icon: Icons.trash, badge: trash.length || null },
    { id: "backup", label: "ब्याकअप", icon: Icons.backup },
    { id: "settings", label: "सेटिङ", icon: Icons.settings },
  ];

  const viewTitle = {
    home: "सबै फाइलहरू", folders: "फोल्डरहरू", favorites: "मनपर्ने",
    documents: "डकुमेन्टहरू", trash: "ट्र्याश", backup: "ब्याकअप",
    settings: "सेटिङ", "folder-detail": activeFolder?.name || "फोल्डर"
  }[view];

  return (
    <>
      <style>{css}</style>
      <div className="app">
        {/* SIDEBAR */}
        <div className="sidebar">
          <div className="sidebar-logo">
            <div className="logo-icon">📸</div>
            <div>
              <div className="logo-text">मेरो फोटो</div>
              <div className="logo-sub">MERO PHOTO v1.0</div>
            </div>
          </div>

          <div className="sidebar-accounts">
            <div className="sidebar-section-label">खाताहरू</div>
            {accounts.map(acc => (
              <div key={acc.id} className={`account-chip ${activeAccount === acc.id ? "active" : ""}`}
                onClick={() => setActiveAccount(acc.id)}>
                <div className="account-avatar" style={{ background: acc.color + "33", color: acc.color }}>
                  {acc.name.charAt(0).toUpperCase()}
                </div>
                <div className="account-info">
                  <div className="account-name">{acc.name}</div>
                  <div className="account-email">{acc.email}</div>
                </div>
                {activeAccount === acc.id && <div className="account-dot" />}
              </div>
            ))}
            <div className="account-chip" onClick={() => setModal("add-account")}>
              <div className="account-avatar" style={{ background: "var(--bg4)", color: "var(--text3)" }}>+</div>
              <div className="account-info">
                <div className="account-name" style={{ color: "var(--text3)" }}>खाता थप्नुस्</div>
              </div>
            </div>
          </div>

          <div className="nav-items">
            <div className="sidebar-section-label" style={{ marginBottom: 10 }}>नेभिगेसन</div>
            {navItems.map(item => (
              <div key={item.id} className={`nav-item ${(view === item.id || (view === "folder-detail" && item.id === "folders")) ? "active" : ""}`}
                onClick={() => { setView(item.id); setSelected([]); }}>
                <Icon d={item.icon} size={16} />
                {item.label}
                {item.badge ? <div className="nav-badge">{item.badge}</div> : null}
              </div>
            ))}
          </div>

          <div className="storage-bar">
            <div className="storage-label">
              <span>भण्डारण</span>
              <span>{formatSize(totalSize)}</span>
            </div>
            <div className="storage-track"><div className="storage-fill" style={{ width: `${storageUsedPct}%` }} /></div>
            <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 5 }}>{storageUsedPct.toFixed(1)}% प्रयोग भएको</div>
          </div>
        </div>

        {/* MAIN */}
        <div className="main">
          {/* TOP BAR */}
          <div className="topbar">
            <div className="topbar-title">{viewTitle}</div>
            <div className="search-wrap">
              <Icon d={Icons.search} size={15} color="var(--text3)" />
              <input placeholder="फाइल खोज्नुस्..." value={searchQ} onChange={e => setSearchQ(e.target.value)} />
              {searchQ && <div onClick={() => setSearchQ("")} style={{ cursor: "pointer", color: "var(--text3)" }}><Icon d={Icons.close} size={13} /></div>}
            </div>
            <div className="topbar-actions">
              <div className={`icon-btn ${viewMode === "grid" ? "active" : ""}`} onClick={() => setViewMode("grid")} title="Grid">
                <Icon d={Icons.grid} size={15} />
              </div>
              <div className={`icon-btn ${viewMode === "large" ? "active" : ""}`} onClick={() => setViewMode("large")} title="Large Grid">
                <Icon d="M3 3h8v8H3z M13 3h8v8h-8z M3 13h8v8H3z M13 13h8v8h-8z" size={15} />
              </div>
              <div className={`icon-btn ${viewMode === "list" ? "active" : ""}`} onClick={() => setViewMode("list")} title="List">
                <Icon d={Icons.list} size={15} />
              </div>
              <div style={{ width: 1, height: 22, background: "var(--border)", margin: "0 2px" }} />
              <button className="btn btn-ghost" onClick={() => setModal("import")} style={{ fontSize: 12, padding: "7px 13px" }}>
                <Icon d={Icons.google} size={13} />आयात
              </button>
              <button className="btn btn-primary" onClick={() => setModal("upload")}>
                <Icon d={Icons.upload} size={14} />अपलोड
              </button>
              <div className="icon-btn" title="फोल्डर बनाउनुस्" onClick={() => setModal("new-folder")}>
                <Icon d={Icons.plus} size={16} />
              </div>
              <div className="icon-btn" title="सहायता" onClick={() => setModal("help")}>
                <Icon d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3 M12 17h.01" size={16} />
              </div>
            </div>
          </div>

          {/* FILTER BAR */}
          {(view === "home" || view === "folder-detail") && (
            <div style={{ padding: "10px 24px 0", borderBottom: "1px solid var(--border)", display: "flex", gap: 8, overflowX: "auto", paddingBottom: 10 }}>
              {[["all","🗂️ सबै"],["photo","📷 फोटो"],["document","📄 डकुमेन्ट"],["video","🎬 भिडियो"],["favorites","❤️ मनपर्ने"]].map(([k,l]) => (
                <div key={k} className={`filter-chip ${filterType === k ? "active" : ""}`} onClick={() => setFilterType(k)}>{l}</div>
              ))}
            </div>
          )}

          {/* CONTENT */}
          <div className="content">{renderContent()}</div>
        </div>
      </div>

      {/* SELECTION BAR */}
      {selected.length > 0 && (
        <div className="selection-bar">
          <div className="sel-count">{selected.length} छानिएको</div>
          <button className="btn btn-ghost" onClick={() => { setMoveTarget(null); setModal("move"); }}>
            <Icon d={Icons.move} size={13} />सार्नुस्
          </button>
          <button className="btn btn-danger" onClick={deleteSelected}>
            <Icon d={Icons.trash} size={13} />मेटाउनुस्
          </button>
          <button className="btn btn-ghost" onClick={() => setSelected([])}>
            <Icon d={Icons.close} size={13} />रद्द
          </button>
        </div>
      )}

      {/* CONTEXT MENU */}
      {contextMenu && (
        <div className="context-menu" style={{ left: Math.min(contextMenu.x, window.innerWidth - 200), top: Math.min(contextMenu.y, window.innerHeight - 300) }}>
          <div className="ctx-item" onClick={() => { setLightbox(contextMenu.file); setContextMenu(null); }}>
            <Icon d={Icons.photo} size={14} />खोल्नुस्
          </div>
          <div className="ctx-item" onClick={() => { toggleFavorite(contextMenu.file.id); setContextMenu(null); }}>
            <Icon d={Icons.heart} size={14} />{contextMenu.file.favorite ? "मनपर्नेबाट हटाउनुस्" : "मनपर्नेमा थप्नुस्"}
          </div>
          <div className="ctx-item" onClick={() => { setRenameTarget(contextMenu.file); setRenameVal(contextMenu.file.name); setModal("rename"); setContextMenu(null); }}>
            <Icon d={Icons.rename} size={14} />नाम परिवर्तन
          </div>
          <div className="ctx-item" onClick={() => { setMoveTarget(contextMenu.file); setModal("move"); setContextMenu(null); }}>
            <Icon d={Icons.move} size={14} />फोल्डरमा सार्नुस्
          </div>
          <div className="ctx-sep" />
          <a href={contextMenu.file.data} download={contextMenu.file.name} style={{ textDecoration: "none" }}>
            <div className="ctx-item" onClick={() => setContextMenu(null)}>
              <Icon d={Icons.download} size={14} />डाउनलोड
            </div>
          </a>
          <div className="ctx-sep" />
          <div className="ctx-item danger" onClick={() => { deleteFile(contextMenu.file.id); setContextMenu(null); }}>
            <Icon d={Icons.trash} size={14} />ट्र्याशमा पठाउनुस्
          </div>
        </div>
      )}

      {/* LIGHTBOX */}
      {renderLightbox()}

      {/* MODALS */}
      {renderModal()}

      {/* TOASTS */}
      <div className="toast-wrap">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.type}`}>
            <div className="toast-dot" />
            {t.msg}
          </div>
        ))}
      </div>
    </>
  );
}