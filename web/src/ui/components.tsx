"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Plus, Check, CircleX, Moon, X, type LucideIcon } from "lucide-react";
import type { RuleConfig, Role } from "../game/types";
import { actionDuration } from "../game/rules";
import { ROLES } from "../game/types";
import { preset, SUPPORTED_PLAYER_COUNTS } from "../game/config";
import { roleNames, roleRules } from "./content";
import type { PublicRoom } from "./contracts";

export function IconButton({ icon: Icon, label, caption, ...props }: { icon: LucideIcon; label: string; caption?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className="icon-button" title={label} aria-label={label} {...props}><Icon size={caption ? 17 : 20} strokeWidth={1.6} aria-hidden />{caption && <small>{caption}</small>}</button>;
}
export function Brand({ back }: { back?: string }) {
  return <header className="site-header"><Link href={back ?? "/"} className="brand">{back ? <ArrowLeft size={20} aria-hidden /> : <Moon size={22} strokeWidth={1.4} aria-hidden />}<span>狼人杀</span></Link></header>;
}
export function Modal({ open, title, onClose, children, privatePanel = false }: { open: boolean; title: string; onClose: () => void; children: React.ReactNode; privatePanel?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null); const titleId = useId();
  useEffect(() => { if (open) dialog.current?.showModal(); else dialog.current?.close(); }, [open]);
  return <dialog ref={dialog} aria-labelledby={titleId} className={`modal ${privatePanel ? "private-modal" : ""}`} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="modal-header"><h2 id={titleId} hidden={privatePanel}>{title}</h2><IconButton icon={X} label="关闭面板" onClick={onClose} /></div><div className="modal-body">{children}</div>
  </dialog>;
}
export function RuleList({ config }: { config: RuleConfig }) {
  return <div className="rules-list"><div className="section-heading"><h3>本局规则</h3><span>{config.winMode === "edge" ? "屠边" : "人数胜负"}</span></div>
    <p>{config.winMode === "edge" ? "平民全部出局或神职全部出局，狼人获胜。" : "存活狼人数不少于存活好人数，狼人获胜。"}狼人全部出局则好人获胜，全员出局为平局。</p>
    {ROLES.filter((role) => config.roles[role] > 0).map((role) => <section key={role}><h4>{roleNames[role]} <span>× {config.roles[role]}</span></h4><p>{roleRules[role]}</p></section>)}
    <p>夜晚依次呼叫守卫、狼人、女巫、预言家。出局不自动公开身份，猎人除外。</p>
  </div>;
}
export function ConfigEditor({ value, onChange }: { value: RuleConfig; onChange: (config: RuleConfig) => void }) {
  const count = Object.values(value.roles).reduce((a, b) => a + b, 0);
  return <div className="config-editor"><fieldset><legend>对局人数</legend><div className="segments count-segments">{SUPPORTED_PLAYER_COUNTS.map((n) => <button type="button" key={n} aria-pressed={n === count} onClick={() => onChange(preset(n, value.winMode))}>{n} 人</button>)}</div></fieldset>
    <fieldset><legend>胜负规则</legend><div className="segments"><button type="button" aria-pressed={value.winMode === "edge"} onClick={() => onChange({ ...value, winMode: "edge" })}>屠边</button><button type="button" aria-pressed={value.winMode === "parity"} onClick={() => onChange({ ...value, winMode: "parity" })}>人数胜负</button></div></fieldset>
    <div className="composition">{ROLES.map((role) => <div className="composition-row" key={role}><span>{roleNames[role]}</span><span className="count-number">{value.roles[role]}</span></div>)}</div>
    <details className="advanced"><summary>自定义配比</summary><div className="custom-counts">{ROLES.map((role) => <label key={role}>{roleNames[role]}<input aria-label={`${roleNames[role]}数量`} type="number" min="0" max={["seer", "witch", "guard", "hunter"].includes(role) ? 1 : 12} value={value.roles[role]} onChange={(e) => onChange({ ...value, roles: { ...value.roles, [role]: Number(e.target.value) } })} /></label>)}</div></details>
  </div>;
}
export function Avatar({ number }: { number: number }) {
  return <img className="avatar" alt="" width="40" height="40" src={`/art/avatar-${number}.webp`} />;
}

export function SeatGrid({ marker, players, capacity, selected, ownId, onSelect, disabled, mode = "public", action = false }: {
  marker?: (id: string) => string | undefined;
  players: { id: string; seat: number; name: string; avatar?: number; alive?: boolean; ready?: boolean; revealedRole?: Role | null }[];
  capacity?: number; selected?: string | null; ownId?: string; onSelect?: (id: string | null, seat: number) => void;
  disabled?: (id: string) => boolean; mode?: "public" | "target" | "lobby"; action?: boolean;
}) {
  const slots: { id: string | null; seat: number; name: string; avatar?: number; alive?: boolean; ready?: boolean; revealedRole?: Role | null }[] = Array.from({ length: capacity ?? players.length }, (_, i) => players.find((p) => p.seat === i + 1) ?? { id: null, seat: i + 1, name: "空座位" });
  return <div className={`seat-grid ${mode}${action ? " action-targets" : ""}`} data-count={action ? slots.length : undefined} role={onSelect ? "group" : undefined} aria-label="玩家座位">{slots.map((p) => {
    const unavailable = p.id !== null && (p.alive === false || disabled?.(p.id));
    const badge = p.id && marker?.(p.id);
    const content = action ? <><span className="action-seat-top"><span className="seat-no">{String(p.seat).padStart(2, "0")}</span>{badge && <small>{badge}</small>}{p.id === selected ? <Check size={16} aria-hidden /> : p.alive === false ? <CircleX size={16} aria-hidden /> : p.id === ownId ? <span>本人</span> : null}</span><span className="seat-name">{p.name}</span></>
      : <>{p.id && mode !== "target" && <Avatar number={p.avatar ?? p.seat} />}<span className="seat-no">{String(p.seat).padStart(2, "0")}</span><span className="seat-name">{p.name}</span><span className="seat-status">{p.id === ownId && <span className="seat-self">本人 · </span>}{p.id === null ? "待入场" : p.alive === false ? "已出局" : mode === "lobby" ? p.ready ? "已准备" : "未准备" : p.revealedRole ? roleNames[p.revealedRole] : "存活"}</span>{mode === "lobby" && p.id === null && <Plus className="seat-check" size={14}/>}{(mode === "lobby" ? p.ready : p.id != null && p.id === selected) && <Check className="seat-check" size={18} aria-hidden />}</>;
    return onSelect ? <button type="button" key={p.id ?? p.seat} className="seat" data-empty={!p.id} data-ready={p.ready} data-own={p.id === ownId || undefined} aria-label={`${p.seat}号 ${p.name}`} title={`${p.seat}号 ${p.name}${p.alive === false ? " · 已出局" : ""}`} aria-description={p.alive === false ? "已出局" : badge || (mode === "lobby" && p.id ? p.ready ? "已准备" : "未准备" : undefined)} aria-pressed={p.id !== null && selected === p.id} disabled={mode === "lobby" ? p.id !== null && p.id !== ownId : p.id === null || unavailable} onClick={() => onSelect(p.id, p.seat)}>{content}</button>
      : <div key={p.seat} title={`${p.seat}号 ${p.name}`} data-own={p.id === ownId || undefined} className={`seat ${p.alive === false ? "eliminated" : ""}`}>{content}</div>;
  })}</div>;
}
export function NextButton({ children, busy, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return <button className="button primary" {...props} disabled={busy || props.disabled}><span>{busy ? "正在保存" : children}</span><ArrowRight size={19} aria-hidden /></button>;
}

export function WindowCountdown({ view, receivedAt, compact = false }: {
  view: Pick<PublicRoom, "nightRole" | "window" | "paused" | "serverTime">; receivedAt: number; compact?: boolean;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(timer); }, []);
  if (!view.window) return null;
  if (view.window.waiting && !view.paused) return <div className={`countdown waiting${compact ? " compact" : ""}`} role="status"><strong>等待操作</strong></div>;
  const remaining = view.paused ? view.window.remainingMs ?? 0
    : Math.max(0, view.window.deadline - view.serverTime - Math.max(0, now - receivedAt));
  const duration = actionDuration(view.nightRole ?? "hunter");
  return <div className={`countdown${compact ? " compact" : ""}`} role="timer" aria-live="off" aria-label="窗口剩余时间">{compact && <i aria-hidden className="timer-line" data-urgent={remaining <= 3000} style={{transform: `scaleX(${Math.min(1, remaining/duration)})`}}/>}{Math.ceil(remaining / 1000).toString().padStart(2, "0")}<span>秒</span></div>;
}
