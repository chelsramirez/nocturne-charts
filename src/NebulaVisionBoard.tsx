import { useState, useRef, useEffect, type ChangeEvent, type KeyboardEvent } from "./grok-canvas";
import { type PersonProfile } from "./core";

interface NgVisionItem { id: string; kind: "goal" | "photo"; text: string; src?: string; area: string }

const NG_VISION_AREAS = ["Love", "Home", "Career", "Health", "Travel", "Creativity", "Growth", "Joy"];

const NG_VISION_PROMPTS = ["A goal for 2027", "A place I want to visit", "Something I want to learn", "How I want to feel"];

function ngVisionKey(personId: string): string {
  return "nocturne_vision_board_v1_" + personId;
}

function ngReadVision(personId: string): NgVisionItem[] {
  try {
    const raw = window.localStorage.getItem(ngVisionKey(personId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => x && typeof x.id === "string") : [];
  } catch {
    return [];
  }
}

function ngDownscaleImage(file: File, maxSide: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error("no canvas")); return; }
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.74));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src = url;
  });
}

function NebulaVisionBoard({ person, onBack }: { person: PersonProfile; onBack: () => void }) {
  const [items, setItems] = useState<NgVisionItem[]>(() => ngReadVision(person.id));
  const [goal, setGoal] = useState<string>("");
  const [area, setArea] = useState<string>("Growth");
  const [note, setNote] = useState<string>("");
  const fileRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => { setItems(ngReadVision(person.id)); setNote(""); }, [person.id]);
  const save = (next: NgVisionItem[]) => {
    setItems(next);
    try {
      window.localStorage.setItem(ngVisionKey(person.id), JSON.stringify(next));
      setNote("Saved on this device only.");
    } catch {
      setNote("This device's storage is full, so the latest change could not be saved. Remove a photo and try again.");
    }
  };
  const addGoal = (text: string) => {
    const t = text.trim();
    if (!t) return;
    save([...items, { id: "g" + Date.now() + Math.floor(Math.random() * 1000), kind: "goal", text: t.slice(0, 140), area }]);
    setGoal("");
  };
  const addPhotos = async (files: FileList | null) => {
    if (!files || !files.length) return;
    const added: NgVisionItem[] = [];
    for (const f of Array.from(files).slice(0, 8)) {
      if (!f.type.startsWith("image/")) continue;
      try {
        const src = await ngDownscaleImage(f, 720);
        added.push({ id: "p" + Date.now() + Math.floor(Math.random() * 10000), kind: "photo", text: "", src, area });
      } catch {
        setNote("One photo could not be read. Try a JPG or PNG.");
      }
    }
    if (added.length) save([...items, ...added]);
    if (fileRef.current) fileRef.current.value = "";
  };
  const remove = (id: string) => save(items.filter((x) => x.id !== id));
  return (
    <section className="ng-panel" data-testid="vision-board-panel" aria-label="2027 vision board">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
        <button type="button" className="ng-btn" data-testid="feature-back" onClick={onBack}>← Back to Birth Chart</button>
        <span className="ng-muted">For {person.name}</span>
      </div>
      <h2 data-ng-heading="1">2027 Vision Board</h2>
      <p className="ng-muted" style={{ margin: "0 0 12px" }}>Add goals and your own photos for {person.name}. Everything stays on this device and is never uploaded.</p>
      <div style={{ display: "grid", gap: 8, marginBottom: 12 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input
            type="text"
            value={goal}
            data-testid="vision-goal-input"
            aria-label="New goal"
            placeholder="Write a goal or intention"
            maxLength={140}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setGoal(e.target.value)}
            onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => { if (e.key === "Enter") { e.preventDefault(); addGoal(goal); } }}
            style={{ flex: "1 1 200px", minHeight: 46, borderRadius: 14, padding: "8px 12px", fontSize: 15, background: "rgba(20,12,38,.8)", border: "1px solid rgba(255,255,255,.3)", color: "#fbf7ff" }}
          />
          <select aria-label="Area of life" value={area} onChange={(e: ChangeEvent<HTMLSelectElement>) => setArea(e.target.value)} style={{ minHeight: 46, borderRadius: 14, padding: "8px 10px", fontSize: 14, background: "rgba(20,12,38,.8)", border: "1px solid rgba(255,255,255,.3)", color: "#fbf7ff" }}>
            {NG_VISION_AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" className="ng-btn ng-primary" data-testid="vision-add-goal" onClick={() => addGoal(goal)}>＋ Add goal</button>
          <button type="button" className="ng-btn" data-testid="vision-add-photo" onClick={() => fileRef.current && fileRef.current.click()}>🖼 Add photos</button>
          <input ref={fileRef} type="file" accept="image/*" multiple aria-label="Choose photos" data-testid="vision-file" style={{ display: "none" }} onChange={(e: ChangeEvent<HTMLInputElement>) => { void addPhotos(e.target.files); }} />
        </div>
      </div>
      {items.length === 0 ? (
        <div data-testid="vision-empty" style={{ borderRadius: 20, border: "1px dashed rgba(255,255,255,.35)", padding: 16, background: "rgba(255,255,255,.04)" }}>
          <h3 data-ng-heading="1">Start your 2027 board</h3>
          <p className="ng-muted" style={{ margin: "0 0 10px" }}>Tap a prompt to add it, then edit it by removing and rewriting, or add your own photos.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {NG_VISION_PROMPTS.map((p) => (
              <button key={p} type="button" className="ng-btn" onClick={() => addGoal(p)}>{p}</button>
            ))}
          </div>
        </div>
      ) : (
        <div data-testid="vision-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 10, gridAutoFlow: "dense" }}>
          {items.map((it, i) => (
            <div key={it.id} data-kind={it.kind} style={{ position: "relative", borderRadius: 18, overflow: "hidden", border: "1px solid rgba(255,255,255,.26)", background: it.kind === "goal" ? (i % 3 === 0 ? "linear-gradient(145deg,#fff4e8,#efd9f5)" : i % 3 === 1 ? "rgba(255,255,255,.10)" : "rgba(244,185,216,.16)") : "rgba(20,12,38,.7)", color: it.kind === "goal" && i % 3 === 0 ? "#2c1945" : "#fbf7ff", minHeight: it.kind === "photo" ? 150 : 120, gridColumn: it.kind === "photo" && i % 4 === 1 ? "span 2" : undefined, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
              {it.kind === "photo" && it.src ? (
                <img src={it.src} alt={"Vision board photo " + (i + 1)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                <div style={{ padding: "14px 12px 12px" }}>
                  <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: ".05em", textTransform: "uppercase", opacity: 0.8, marginBottom: 6 }}>{it.area}</div>
                  <div style={{ fontFamily: "Fraunces, Georgia, serif", fontSize: 18, lineHeight: 1.25 }}>{it.text}</div>
                </div>
              )}
              {it.kind === "photo" && <span style={{ position: "relative", margin: 8, alignSelf: "flex-start", fontSize: 11.5, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: "rgba(20,12,38,.75)", color: "#fff" }}>{it.area}</span>}
              <button type="button" aria-label="Remove from vision board" onClick={() => remove(it.id)} style={{ position: "absolute", top: 6, right: 6, width: 34, height: 34, borderRadius: 17, border: "1px solid rgba(255,255,255,.5)", background: "rgba(20,12,38,.78)", color: "#fff", cursor: "pointer", fontSize: 16, lineHeight: 1 }}>×</button>
            </div>
          ))}
        </div>
      )}
      {note && <p className="ng-muted" role="status" style={{ margin: "10px 0 0" }}>{note}</p>}
    </section>
  );
}

export default NebulaVisionBoard;
