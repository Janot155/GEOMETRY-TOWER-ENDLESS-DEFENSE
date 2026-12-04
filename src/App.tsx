import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "./lib/supabase";

type UpgradeId = "damage" | "speed" | "health" | "range" | "armor" | "coins";
type Profile = { diamonds: number; bestWave: number; totalKills: number; totalCoins: number; runs: number; upgrades: Partial<Record<UpgradeId, number>> };
type Run = { wave: number; cleared: number; kills: number; coins: number; seconds: number };
type Enemy = { x: number; y: number; hp: number; max: number; speed: number; r: number; color: string; sides: number; reward: number; damage: number; attack: number; boss: boolean; spin: number };
type Bullet = { x: number; y: number; vx: number; vy: number; life: number; damage: number };
type Engine = { wave: number; cleared: number; coins: number; earned: number; kills: number; hp: number; maxHp: number; elapsed: number; left: number; spawned: number; spawnTimer: number; fireTimer: number; intermission: number; enemies: Enemy[]; bullets: Bullet[]; paused: boolean; ended: boolean; damage: number; fireRate: number; range: number; armor: number; coinMult: number; temp: Record<string, number> };

const SAVE = "geometry-tower-profile-v3";
const EMPTY: Profile = { diamonds: 0, bestWave: 0, totalKills: 0, totalCoins: 0, runs: 0, upgrades: {} };
const PERMANENT: { id: UpgradeId; name: string; desc: string; base: number; max: number }[] = [
  { id: "damage", name: "Core damage", desc: "+12% projectile damage per level", base: 5, max: 20 },
  { id: "speed", name: "Rapid targeting", desc: "Fire 5% faster per level", base: 7, max: 20 },
  { id: "health", name: "Reinforced core", desc: "+15 starting tower health per level", base: 6, max: 20 },
  { id: "range", name: "Extended sensors", desc: "+20 attack range per level", base: 6, max: 15 },
  { id: "armor", name: "Titanium plating", desc: "Reduce incoming damage by 3% per level", base: 9, max: 15 },
  { id: "coins", name: "Salvage protocol", desc: "+8% coins from kills per level", base: 8, max: 15 },
];
const TEMP = [
  { id: "damage", name: "Overcharge", desc: "+22% damage", cost: 18 },
  { id: "speed", name: "Rapid core", desc: "Fire 10% faster", cost: 24 },
  { id: "health", name: "Repair hull", desc: "+25 max health and repair", cost: 20 },
  { id: "range", name: "Long sight", desc: "+35 attack range", cost: 17 },
  { id: "armor", name: "Titanium skin", desc: "Reduce damage taken", cost: 36 },
  { id: "coins", name: "Salvage boost", desc: "+15% coin rewards", cost: 30 },
  { id: "multi", name: "Split barrel", desc: "+1 projectile per shot", cost: 95 },
];
const price = (base: number, level: number) => Math.round(base * Math.pow(1.48, level));
function readSave(): Profile {
  try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(SAVE) || "{}") }; } catch { return { ...EMPTY }; }
}

function Auth({ onGuest, onLogin }: { onGuest: () => void; onLogin: (s: Session) => void }) {
  const [mode, setMode] = useState<"login" | "register" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) { setError("Cloud login is not configured. Start Offline Demo or add the two Supabase environment variables in Vercel."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      if (mode === "register") {
        const { data, error: e } = await supabase.auth.signUp({ email: email.trim(), password });
        if (e) throw e;
        if (data.session) onLogin(data.session); else setMessage("Account created. Confirm your email, then sign in.");
      } else if (mode === "login") {
        const { data, error: e } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (e) throw e;
        if (data.session) onLogin(data.session);
      } else {
        const { error: e } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
        if (e) throw e;
        setMessage("Password reset email sent.");
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Authentication failed."); }
    finally { setBusy(false); }
  };
  return <div className="auth-page"><div className="auth-top"><div className="mark">◇</div><div><b>GEOMETRY <span>TOWER</span></b><small>ENDLESS DEFENSE PROTOCOL</small></div></div><div className="auth-grid"><section className="pitch"><div className="eyebrow">● INFINITE WAVES · ONE TOWER</div><h1>DEFEND.<br/><i>EVOLVE.</i><br/>SURVIVE.</h1><p>Geometric threats are closing in. Build your defense, earn permanent diamonds and see how far your tower can go.</p><div className="pitch-stats"><div><b>∞</b><small>ENDLESS WAVES</small></div><div><b>06</b><small>PERMANENT TECHS</small></div><div><b>07</b><small>ENEMY SHAPES</small></div></div></section><section className="auth-card"><div className="eyebrow">PLAYER ACCESS</div><h2>{mode === "register" ? "Create account" : mode === "reset" ? "Reset password" : "Welcome back"}</h2><p className="muted">Save your defense campaign and permanent upgrades.</p><form onSubmit={submit}><label>Email address</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="player@example.com" autoComplete="email" required/>{mode !== "reset" && <><label>Password</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" minLength={6} autoComplete={mode === "register" ? "new-password" : "current-password"} required/></>}{error && <div className="notice error">{error}</div>}{message && <div className="notice success">{message}</div>}<button className="btn primary" disabled={busy || !supabaseConfigured}>{busy ? "PLEASE WAIT…" : mode === "register" ? "CREATE ACCOUNT" : mode === "reset" ? "SEND RESET LINK" : "SIGN IN"} <span>→</span></button></form><div className="auth-actions">{mode === "login" ? <><button onClick={() => setMode("register")}>Create account</button><button onClick={() => setMode("reset")}>Forgot password?</button></> : <button onClick={() => setMode("login")}>Back to sign in</button>}</div><div className="divider"><span/> OR <span/></div><button className="btn secondary" onClick={onGuest}>▣ PLAY OFFLINE DEMO</button><p className="auth-foot">{supabaseConfigured ? "Cloud authentication is configured." : "Offline progress saves in this browser. Cloud login activates after Supabase setup."}</p></section></div></div>;
}

function Game({ profile, onFinish, onLeave }: { profile: Profile; onFinish: (r: Run) => void; onLeave: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Engine | null>(null);
  const [hud, setHud] = useState({ wave: 1, coins: 0, hp: 100, max: 100, kills: 0, enemies: 5, cleared: 0 });
  const [shop, setShop] = useState(false);
  const [paused, setPaused] = useState(false);
  const [dead, setDead] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const u = profile.upgrades;
    const maxHp = 100 + (u.health || 0) * 15;
    const e: Engine = { wave: 1, cleared: 0, coins: 0, earned: 0, kills: 0, hp: maxHp, maxHp, elapsed: 0, left: 6, spawned: 0, spawnTimer: .45, fireTimer: .12, intermission: 0, enemies: [], bullets: [], paused: false, ended: false, damage: 13 * (1 + (u.damage || 0) * .12), fireRate: .72 * (1 - (u.speed || 0) * .025), range: 270 + (u.range || 0) * 20, armor: Math.min(.5, (u.armor || 0) * .03), coinMult: 1 + (u.coins || 0) * .08, temp: {} };
    engineRef.current = e;
    let raf = 0, last = 0, ui = 0, disposed = false;
    const resize = () => { const r = canvas.getBoundingClientRect(); const dpr = Math.min(window.devicePixelRatio || 1, 2); canvas.width = Math.max(320, Math.round(r.width * dpr)); canvas.height = Math.max(350, Math.round(r.height * dpr)); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    resize();
    const observer = new ResizeObserver(resize); observer.observe(canvas);
    const spawn = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight, side = Math.floor(Math.random() * 4);
      const x = side === 1 ? w + 24 : side === 3 ? -24 : Math.random() * w;
      const y = side === 0 ? -24 : side === 2 ? h + 24 : Math.random() * h;
      const boss = e.wave % 10 === 0 && e.spawned === 0;
      const kinds = [
        { color: "#ff647b", sides: 3, hp: 20, speed: 66, reward: 2, r: 11 },
        { color: "#49aaff", sides: 4, hp: 42, speed: 48, reward: 4, r: 14 },
        { color: "#ffc95c", sides: 0, hp: 16, speed: 91, reward: 3, r: 10 },
        { color: "#b88aff", sides: 5, hp: 75, speed: 36, reward: 8, r: 17 },
        { color: "#ff984e", sides: 6, hp: 120, speed: 30, reward: 12, r: 19 },
        { color: "#e5e9f4", sides: 4, hp: 185, speed: 39, reward: 25, r: 21 },
      ];
      const k = kinds[Math.min(kinds.length - 1, Math.floor(Math.random() * (e.wave < 4 ? 2 : e.wave < 9 ? 4 : 6)))];
      const scale = 1 + e.wave * .115;
      e.enemies.push({ x, y, hp: (boss ? 900 : k.hp) * scale, max: (boss ? 900 : k.hp) * scale, speed: (boss ? 23 : k.speed) * (1 + Math.min(.8, e.wave * .006)), r: boss ? 33 : k.r, color: boss ? "#ff39bf" : k.color, sides: boss ? 8 : k.sides, reward: boss ? 100 : k.reward, damage: boss ? 19 : 8 + e.wave * .6, attack: 0, boss, spin: Math.random() * 6 });
      e.spawned++; e.left--;
    };
    const finish = () => {
      if (e.ended) return;
      e.ended = true; setDead(true);
      onFinish({ wave: e.wave, cleared: e.cleared, kills: e.kills, coins: e.earned, seconds: Math.floor(e.elapsed) });
    };
    const clearWave = () => { e.cleared = e.wave; const bonus = 8 + e.wave * 2; e.coins += bonus; e.earned += bonus; e.intermission = 1.6; };
    const loop = (now: number) => {
      if (disposed || e.ended) return;
      const dt = last ? Math.min((now - last) / 1000, .04) : .016; last = now;
      const w = canvas.clientWidth, h = canvas.clientHeight, cx = w / 2, cy = h / 2;
      if (!e.paused) {
        e.elapsed += dt;
        if (e.intermission <= 0 && e.left > 0) { e.spawnTimer -= dt; if (e.spawnTimer <= 0) { spawn(); e.spawnTimer = Math.max(.18, .78 - e.wave * .012); } }
        e.fireTimer -= dt;
        if (e.fireTimer <= 0) {
          let target: Enemy | null = null, nearest = e.range;
          for (const a of e.enemies) { const d = Math.hypot(a.x - cx, a.y - cy); if (d < nearest) { nearest = d; target = a; } }
          if (target) {
            const angle = Math.atan2(target.y - cy, target.x - cx), count = 1 + (e.temp.multi || 0);
            for (let n = 0; n < count; n++) { const a = angle + (n - (count - 1) / 2) * .14; e.bullets.push({ x: cx, y: cy, vx: Math.cos(a) * 530, vy: Math.sin(a) * 530, life: 1.5, damage: e.damage }); }
          }
          e.fireTimer = Math.max(.16, e.fireRate);
        }
        for (let i = e.enemies.length - 1; i >= 0; i--) {
          const a = e.enemies[i], dx = cx - a.x, dy = cy - a.y, d = Math.hypot(dx, dy) || 1;
          if (d > 44) { a.x += dx / d * a.speed * dt; a.y += dy / d * a.speed * dt; }
          else { a.attack -= dt; if (a.attack <= 0) { e.hp -= a.damage * (1 - e.armor); a.attack = .9; if (e.hp <= 0) { e.hp = 0; finish(); break; } } }
          a.spin += dt;
        }
        for (let i = e.bullets.length - 1; i >= 0; i--) {
          const b = e.bullets[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
          let hit = -1;
          for (let j = 0; j < e.enemies.length; j++) if (Math.hypot(e.enemies[j].x - b.x, e.enemies[j].y - b.y) < e.enemies[j].r + 6) { hit = j; break; }
          if (hit >= 0) {
            const a = e.enemies[hit]; a.hp -= b.damage; e.bullets.splice(i, 1);
            if (a.hp <= 0) { const reward = Math.round(a.reward * e.coinMult); e.coins += reward; e.earned += reward; e.kills++; e.enemies.splice(hit, 1); }
          } else if (b.life <= 0 || b.x < -50 || b.x > w + 50 || b.y < -50 || b.y > h + 50) e.bullets.splice(i, 1);
        }
        if (e.left === 0 && e.enemies.length === 0 && e.intermission <= 0) clearWave();
        if (e.intermission > 0) { e.intermission -= dt; if (e.intermission <= 0) { e.wave++; e.left = 5 + e.wave * 2; e.spawned = 0; e.spawnTimer = .55; } }
      }
      ctx.clearRect(0, 0, w, h);
      const bg = ctx.createLinearGradient(0, 0, w, h); bg.addColorStop(0, "#0b1326"); bg.addColorStop(1, "#080d18"); ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(116,153,198,.075)"; ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 38) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 38) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      const glow = ctx.createRadialGradient(cx, cy, 5, cx, cy, 300); glow.addColorStop(0, "rgba(69,231,211,.13)"); glow.addColorStop(1, "rgba(69,231,211,0)"); ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
      ctx.beginPath(); ctx.arc(cx, cy, e.range, 0, Math.PI * 2); ctx.strokeStyle = "rgba(76,225,209,.15)"; ctx.setLineDash([5, 9]); ctx.stroke(); ctx.setLineDash([]);
      for (const b of e.bullets) { ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fillStyle = "#91fff0"; ctx.shadowColor = "#5cf2db"; ctx.shadowBlur = 12; ctx.fill(); ctx.shadowBlur = 0; }
      for (const a of e.enemies) {
        ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(a.spin); ctx.beginPath();
        if (a.sides === 0) ctx.arc(0, 0, a.r, 0, Math.PI * 2);
        else for (let j = 0; j < a.sides; j++) { const ang = j / a.sides * Math.PI * 2 - Math.PI / 2; const px = Math.cos(ang) * a.r, py = Math.sin(ang) * a.r; if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
        ctx.closePath(); ctx.fillStyle = a.color; ctx.shadowColor = a.color; ctx.shadowBlur = a.boss ? 24 : 12; ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
        ctx.fillStyle = "rgba(0,0,0,.7)"; ctx.fillRect(a.x - a.r, a.y - a.r - 9, a.r * 2, 3); ctx.fillStyle = a.color; ctx.fillRect(a.x - a.r, a.y - a.r - 9, a.r * 2 * Math.max(0, a.hp / a.max), 3);
      }
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(now / 1700); ctx.beginPath(); ctx.moveTo(0, -27); ctx.lineTo(23, 0); ctx.lineTo(0, 27); ctx.lineTo(-23, 0); ctx.closePath(); ctx.fillStyle = "#143a43"; ctx.shadowColor = "#4fe6d0"; ctx.shadowBlur = 28; ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = "#6effe9"; ctx.lineWidth = 2.5; ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fillStyle = "#aafff4"; ctx.fill(); ctx.restore();
      ui += dt; if (ui > .12) { ui = 0; setHud({ wave: e.wave, coins: e.coins, hp: e.hp, max: e.maxHp, kills: e.kills, enemies: e.enemies.length + e.left, cleared: e.cleared }); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { disposed = true; cancelAnimationFrame(raf); observer.disconnect(); engineRef.current = null; };
  }, [profile.upgrades, onFinish]);

  useEffect(() => { if (engineRef.current) engineRef.current.paused = paused || shop; }, [paused, shop]);
  const buy = (id: string, cost: number) => {
    const e = engineRef.current; if (!e || e.coins < cost) return;
    e.coins -= cost; e.temp[id] = (e.temp[id] || 0) + 1;
    if (id === "damage") e.damage *= 1.22;
    if (id === "speed") e.fireRate *= .9;
    if (id === "health") { e.maxHp += 25; e.hp = Math.min(e.maxHp, e.hp + 25); }
    if (id === "range") e.range += 35;
    if (id === "armor") e.armor = Math.min(.8, e.armor + .06);
    if (id === "coins") e.coinMult *= 1.15;
    if (id === "multi") e.temp.multi = Math.min(4, (e.temp.multi || 0) + 1);
    setHud(v => ({ ...v, coins: e.coins }));
  };
  const healthPct = Math.max(0, Math.min(100, hud.hp / Math.max(1, hud.max) * 100));
  return <div className="game-screen"><header className="game-bar"><div className="brand"><div className="mark">◇</div><div><b>GEOMETRY <span>TOWER</span></b><small>ENDLESS DEFENSE</small></div></div><div className="game-stats"><span>WAVE <b>{hud.wave}</b></span><span>◉ <b>{hud.coins}</b></span><span>◇ <b>{profile.diamonds}</b></span><span>KILLS <b>{hud.kills}</b></span></div><div className="game-actions"><button onClick={() => setShop(true)}>UPGRADES</button><button onClick={() => setPaused(true)}>Ⅱ PAUSE</button></div></header><div className="health-wrap"><div><span>TOWER INTEGRITY</span><b>{Math.ceil(hud.hp)} / {hud.max}</b></div><div className="health-track"><i style={{ width: healthPct + "%" }}/></div></div><canvas ref={canvasRef} className="arena"/><div className="game-foot"><span>HOSTILES DETECTED: {hud.enemies}</span><span>WAVES CLEARED: {hud.cleared}</span><span>AUTO-TARGET SYSTEM ACTIVE</span></div>
    {shop && <div className="veil"><section className="modal shop"><button className="close" onClick={() => setShop(false)}>×</button><div className="eyebrow">FIELD MODIFICATIONS</div><h2>Upgrade tower</h2><p className="muted">Spend coins to improve this run. These upgrades reset after defeat.</p><div className="shop-grid">{TEMP.map(t => <article className="shop-card" key={t.id}><b>{t.name}</b><p>{t.desc}</p><button className="btn secondary" disabled={hud.coins < t.cost + ((engineRef.current?.temp[t.id] || 0) * 9)} onClick={() => buy(t.id, t.cost + ((engineRef.current?.temp[t.id] || 0) * 9))}>◉ {t.cost + ((engineRef.current?.temp[t.id] || 0) * 9)} · BUY</button></article>)}</div></section></div>}
    {paused && <div className="veil"><section className="modal pause"><div className="eyebrow">SYSTEM HALTED</div><h2>Run paused</h2><p>Your tower is safe. Resume when you are ready.</p><button className="btn primary" onClick={() => setPaused(false)}>RESUME DEFENSE</button><button className="btn secondary" onClick={onLeave}>ABANDON RUN</button></section></div>}
    {dead && <div className="veil"><section className="modal pause"><div className="eyebrow">CORE DESTROYED</div><h2>Run complete</h2><p>Calculating rewards…</p><button className="btn primary" onClick={onLeave}>RETURN TO COMMAND</button></section></div>}
  </div>;
}

export default function App() {
  const [screen, setScreen] = useState<"auth" | "home" | "game" | "over" | "research" | "stats">("auth");
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile>(() => readSave());
  const [guest, setGuest] = useState(false);
  const [booting, setBooting] = useState(true);
  const [gameKey, setGameKey] = useState(0);
  const [result, setResult] = useState<Run | null>(null);
  const [reward, setReward] = useState(0);
  const [message, setMessage] = useState("");
  const toast = useRef<number | null>(null);
  const notify = useCallback((s: string) => { setMessage(s); if (toast.current) window.clearTimeout(toast.current); toast.current = window.setTimeout(() => setMessage(""), 2800); }, []);
  const sync = useCallback(async (next: Profile, active = session) => {
    setProfile(next); localStorage.setItem(SAVE, JSON.stringify(next));
    if (active && supabase) {
      const { error } = await supabase.from("profiles").upsert({ user_id: active.user.id, email: active.user.email, diamonds: next.diamonds, best_wave: next.bestWave, total_kills: next.totalKills, total_coins: next.totalCoins, total_runs: next.runs, permanent_upgrades: next.upgrades }, { onConflict: "user_id" });
      if (error) notify("Cloud save failed: " + error.message);
    }
  }, [session, notify]);

  useEffect(() => {
    if (!supabase) { setBooting(false); return; }
    let alive = true;
    supabase.auth.getSession().then(({ data }) => { if (alive) { setSession(data.session); if (!data.session) setBooting(false); } });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => { if (alive) setSession(next); });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);
  useEffect(() => {
    if (!session || !supabase) return;
    let alive = true;
    (async () => {
      setBooting(true);
      const { data, error } = await supabase.from("profiles").select("*").eq("user_id", session.user.id).maybeSingle();
      if (error) notify("Profile load failed: " + error.message);
      if (data && alive) {
        const cloud: Profile = { diamonds: Number(data.diamonds || 0), bestWave: Number(data.best_wave || 0), totalKills: Number(data.total_kills || 0), totalCoins: Number(data.total_coins || 0), runs: Number(data.total_runs || 0), upgrades: data.permanent_upgrades || {} };
        setProfile(cloud); localStorage.setItem(SAVE, JSON.stringify(cloud)); setScreen("home");
      } else if (alive) setScreen("home");
      if (alive) setBooting(false);
    })();
    return () => { alive = false; };
  }, [session, notify]);

  const startGuest = () => { setGuest(true); setSession(null); setProfile(readSave()); setScreen("home"); };
  const login = (s: Session) => { setGuest(false); setSession(s); };
  const logout = async () => { if (session && supabase) await supabase.auth.signOut(); setSession(null); setGuest(false); setProfile(readSave()); setScreen("auth"); };
  const finishRun = useCallback(async (r: Run) => {
    let diamonds = 0;
    for (let m = 10; m <= r.cleared; m += 10) diamonds += m >= 100 ? Math.round((m / 10) * 1.5) : Math.max(1, m / 10);
    const next: Profile = { ...profile, diamonds: profile.diamonds + diamonds, bestWave: Math.max(profile.bestWave, r.wave), totalKills: profile.totalKills + r.kills, totalCoins: profile.totalCoins + r.coins, runs: profile.runs + 1 };
    setResult(r); setReward(diamonds); await sync(next); setScreen("over");
  }, [profile, sync]);
  const buyPermanent = (id: UpgradeId) => {
    const item = PERMANENT.find(u => u.id === id); if (!item) return;
    const level = profile.upgrades[id] || 0, cost = price(item.base, level);
    if (level >= item.max || profile.diamonds < cost) return;
    void sync({ ...profile, diamonds: profile.diamonds - cost, upgrades: { ...profile.upgrades, [id]: level + 1 } });
    notify(item.name + " upgraded.");
  };
  const begin = () => { setGameKey(v => v + 1); setResult(null); setReward(0); setScreen("game"); };
  if (booting) return <div className="loading"><div className="loader"/><b>INITIALIZING DEFENSE SYSTEM</b><small>SYNCING PLAYER PROFILE</small></div>;
  if (screen === "auth") return <Auth onGuest={startGuest} onLogin={login}/>;
  if (screen === "game") return <Game key={gameKey} profile={profile} onFinish={finishRun} onLeave={() => setScreen("home")}/>;
  return <div className="shell"><header className="header"><div className="brand"><div className="mark">◇</div><div><b>GEOMETRY <span>TOWER</span></b><small>ENDLESS DEFENSE</small></div></div><nav><button className={screen === "home" ? "active" : ""} onClick={() => setScreen("home")}>COMMAND</button><button className={screen === "research" ? "active" : ""} onClick={() => setScreen("research")}>RESEARCH</button><button className={screen === "stats" ? "active" : ""} onClick={() => setScreen("stats")}>RECORDS</button></nav><div className="player"><span>◇ {profile.diamonds}</span><small>{session?.user.email || (guest ? "GUEST PLAYER" : "LOCAL PLAYER")}</small><button onClick={() => void logout()}>LOG OUT</button></div></header><main className="dashboard">
    {screen === "home" && <><section className="hero"><div className="eyebrow">● DEFENSE SYSTEM READY</div><h1>YOUR TOWER.<br/><i>YOUR LEGACY.</i></h1><p>Hostile geometry detected beyond the perimeter. Upgrade your core, survive endless waves and claim permanent diamonds.</p><div className="hero-buttons"><button className="btn primary" onClick={begin}>▶ START DEFENSE</button><button className="btn secondary" onClick={() => setScreen("research")}>◇ PERMANENT UPGRADES</button></div></section><section className="stat-row"><div><small>BEST WAVE</small><b>{profile.bestWave}</b></div><div><small>TOTAL ELIMINATIONS</small><b>{profile.totalKills.toLocaleString()}</b></div><div><small>COINS EARNED</small><b>{profile.totalCoins.toLocaleString()}</b></div><div><small>RUNS COMPLETED</small><b>{profile.runs}</b></div></section><div className="bottom-grid"><article className="panel"><div className="eyebrow">HOW TO PLAY</div><h2>Build. Defend. Repeat.</h2><p>Enemies spawn around the arena and move toward your tower. Your core automatically targets nearby threats. Spend coins during a run and diamonds between runs.</p></article><article className="panel"><div className="eyebrow">NEXT MILESTONE</div><h2>Wave 10 · Boss encounter</h2><p>Every tenth cleared wave grants permanent diamonds. Reinvest your rewards in stronger permanent technology.</p></article></div></>}
    {screen === "research" && <><div className="page-heading"><div className="eyebrow">PERMANENT TECHNOLOGY</div><h1>CORE <i>RESEARCH</i></h1><p>These upgrades remain active after every run.</p><div className="balance">◇ {profile.diamonds} DIAMONDS AVAILABLE</div></div><div className="research-grid">{PERMANENT.map(item => { const level = profile.upgrades[item.id] || 0, cost = price(item.base, level); return <article className="research-card" key={item.id}><div className="research-icon">◇</div><small>PERMANENT UPGRADE</small><h3>{item.name}</h3><p>{item.desc}</p><div className="level-row"><span>LEVEL</span><b>{level} / {item.max}</b></div><div className="level-bar"><i style={{ width: (level / item.max * 100) + "%" }}/></div><button className="btn secondary" disabled={level >= item.max || profile.diamonds < cost} onClick={() => buyPermanent(item.id)}>{level >= item.max ? "MAX LEVEL" : "◇ " + cost + " · UPGRADE"}</button></article>; })}</div></>}
    {screen === "stats" && <><div className="page-heading"><div className="eyebrow">PLAYER RECORDS</div><h1>YOUR <i>LEGACY</i></h1></div><section className="stat-row"><div><small>BEST WAVE</small><b>{profile.bestWave}</b></div><div><small>ELIMINATIONS</small><b>{profile.totalKills}</b></div><div><small>COINS EARNED</small><b>{profile.totalCoins.toLocaleString()}</b></div><div><small>RUNS</small><b>{profile.runs}</b></div></section><button className="btn primary" onClick={begin}>▶ NEW RUN</button></>}
    {screen === "over" && result && <section className="result-panel"><div className="eyebrow">RUN TERMINATED · CORE DESTROYED</div><h1>DEFENSE <i>COMPLETE</i></h1><p>Your tower held until wave {result.wave}. Every run makes the next one stronger.</p><div className="result-grid"><div><small>FINAL WAVE</small><b>{result.wave}</b></div><div><small>ENEMIES KILLED</small><b>{result.kills}</b></div><div><small>COINS EARNED</small><b>{result.coins}</b></div><div><small>DIAMONDS EARNED</small><b>◇ {reward}</b></div></div><div className="hero-buttons"><button className="btn primary" onClick={begin}>↻ PLAY AGAIN</button><button className="btn secondary" onClick={() => setScreen("research")}>◇ SPEND DIAMONDS</button><button className="btn secondary" onClick={() => setScreen("home")}>MAIN MENU</button></div></section>}
    </main><footer className="footer"><span>GEOMETRY TOWER / V1.2</span><span>{session ? "CLOUD ACCOUNT" : "LOCAL SAVE"} · ENDLESS DEFENSE</span><button onClick={() => notify(supabaseConfigured ? "Cloud authentication configured." : "Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel to enable accounts.")}>ACCOUNT STATUS</button></footer>{message && <div className="toast">{message}</div>}</div>;
}
