"use client";
import { useState } from "react";
import { Check, Pause, Play, RotateCcw, Settings, Square, UserMinus } from "lucide-react";
import { IconButton, NextButton, SeatGrid } from "./components";
import { phaseNames, roleNames } from "./content";
import { errorText } from "./api";
import type { RoomController } from "./use-room";
import type { VoiceController } from "./use-narration";
import { VoiceControls } from "./voice-controls";

export function HostControls({ controller: c, voice }: { controller: RoomController; voice: VoiceController }) {
  const [target, setTarget] = useState<string | null | undefined>(undefined); const [abort, setAbort] = useState(false); const [publish, setPublish] = useState<string | null>(null);
  const v = c.view!; const host = c.host; const blocked = c.busy || !!c.pending || !c.leader;
  if (!host) return <p role="status">正在同步主持状态</p>;
  const dirty = target !== undefined && target !== host.dayDraft?.targetId;
  const seat = (id: string | null) => id ? `${v.players.find((p) => p.id === id)?.seat} 号` : "无人出局";
  return <div className="host-controls"><div className="host-mode"><strong>{voice.mode === "text" ? "文字主持" : "语音主持"}</strong>{voice.mode === "voice" && <span>{voice.rate}×</span>}<span className={c.leader ? "success" : "muted"}>{c.leader ? "当前页面主持" : "另一页面主持中"}</span></div>
    {!c.leader && <NextButton onClick={() => void c.claim()}>使用当前页面主持</NextButton>}
    {!!c.error && <p className="error" role="alert">{errorText(c.error)}</p>}
    {c.pending && <button className="button secondary full-width" disabled={c.busy} onClick={() => void c.send()}>重试原请求</button>}
    {voice.completionRetry && !c.pending && <button className="button secondary full-width" disabled={blocked} onClick={voice.retryCompletion}><RotateCcw size={18} aria-hidden />重试播报确认</button>}
    <section className="host-cue"><h3>{v.narration.pending ? "公共公告" : v.nightRole ? `${roleNames[v.nightRole]}${v.phase === "night_close" ? "请闭眼" : "请睁眼"}` : phaseNames[v.phase]}</h3>
      {voice.text && <p className="cue-caption">{voice.text}</p>}
      {v.narration.pending ? voice.mode === "text" ? <NextButton disabled={blocked} onClick={() => void c.send({ type: "announcement_done", cueId: v.narration.pending!.id })}>公开公告已读完</NextButton> : <p role="status">{v.paused ? "公告尚未播完" : "等待公共播报完成"}</p> : null}
      {v.paused ? v.pauseReason === "host_unavailable" ? <p role="status">正在自动恢复主持</p> : <NextButton disabled={blocked || !voice.ready || (voice.mode === "text" && !!v.narration.pending)} onClick={() => void c.send({ type: "resume" })}><Play size={18} aria-hidden />恢复对局</NextButton>
        : v.phase === "lobby" ? <NextButton disabled={blocked || !host.canStart || !!v.narration.pending || !voice.ready} onClick={() => void c.send({ type: "start" })}>开始发牌</NextButton>
          : v.phase === "reveal" ? <NextButton disabled={blocked || !host.canBeginNight} onClick={() => void c.send({ type: "begin_night" })}>开始首夜</NextButton>
            : host.cueId && voice.mode === "text" ? <NextButton disabled={blocked || !!v.narration.pending} onClick={() => void c.send({ type: "cue_ack" })}>{v.phase === "dawn" ? "发布出局公告" : "当前指令完成"}</NextButton>
              : v.phase === "night_action" ? <p className="muted">{v.window?.waiting ? "等待操作完成" : "等待固定窗口结束"}</p> : null}
    </section>
    {v.phase === "dawn" && !v.paused && (v.sheriffElection === "hands" || v.sheriffElection === "speech") && <NextButton disabled={blocked} onClick={() => void c.send({ type: v.sheriffElection === "hands" ? "sheriff_speech" : "sheriff_complete" })}>{v.sheriffElection === "hands" ? "举手结束，开始竞选" : "竞选完成，公布昨夜结果"}</NextButton>}
    {v.phase === "day" && <section className="vote-form"><div className="section-heading"><h3>白天投票结果</h3><span>{dirty ? "改选未保存" : host.dayDraft?.confirmed ? "待发布" : "草案"}</span></div>
      <SeatGrid players={v.players} mode="target" selected={target === undefined ? host.dayDraft?.targetId : target} disabled={() => blocked || v.paused} onSelect={(id) => { setTarget(id); setPublish(null); }} />
      <button className="pass-choice" aria-pressed={(target === undefined ? host.dayDraft?.targetId : target) === null} disabled={blocked || v.paused} onClick={() => { setTarget(null); setPublish(null); }}>本轮无人出局</button>
      <NextButton disabled={blocked || v.paused || target === undefined} onClick={async () => { setPublish(null); if (await c.send({ type: "day_draft", targetId: target! })) setTarget(undefined); }}>保存草案</NextButton>
      {host.dayDraft && <div className="draft-review"><h4>{seat(host.dayDraft.targetId)}{host.dayDraft.targetId ? "出局" : ""}</h4><span>{dirty ? "改选未保存" : host.dayDraft.confirmed ? "已核对，等待发布" : "尚未确认"}</span>
        {!host.dayDraft.confirmed ? <button className="button secondary" disabled={blocked || v.paused || dirty} onClick={() => void c.send({ type: "day_confirm", draftId: host.draftId! })}><Check size={18} aria-hidden />确认待发布</button>
          : publish !== null && publish === host.draftId ? <div className="confirm-inline"><p>确认发布：{seat(host.dayDraft.targetId)}{host.dayDraft.targetId ? "出局" : ""}？</p><NextButton disabled={blocked || v.paused || dirty || !!v.narration.pending} onClick={() => { setPublish(null); void c.send({ type: "day_publish", draftId: publish }); }}>确认发布</NextButton><button className="text-link" onClick={() => setPublish(null)}>取消</button></div>
            : <NextButton disabled={blocked || v.paused || dirty || !!v.narration.pending} onClick={() => setPublish(host.draftId)}>发布结果</NextButton>}
      </div>}
    </section>}
    <details className="broadcast" open={v.phase === "lobby" || v.phase === "end" || v.paused || !!voice.problem || voice.status === "failed"}>
      <summary><Settings size={16} />播报设置</summary>
      <VoiceControls voice={voice} disabled={blocked} changeAllowed={["lobby", "end"].includes(v.phase) || v.paused} />
    </details>
    {v.phase === "lobby" && <section className="host-roster"><h3>席位维护</h3>{v.players.filter((p) => p.id !== v.self.playerId).map((p) => <div key={p.id}><span>{p.seat} 号 · {p.name}</span><IconButton icon={UserMinus} label={`移除${p.seat}号`} disabled={blocked} onClick={() => { if (window.confirm(`移除 ${p.seat} 号 ${p.name}？`)) void c.send({ type: "kick", playerId: p.id }); }} /></div>)}</section>}
    {!["lobby", "end"].includes(v.phase) && <section className="host-maintenance">{!v.paused && <button className="button secondary" disabled={blocked} onClick={() => void c.send({ type: "pause" })}><Pause size={18} aria-hidden />暂停对局</button>}
      <details><summary>更多操作</summary>{abort ? <div className="confirm-inline"><p>确认中止本局？</p><button className="button danger" disabled={blocked} onClick={() => { setAbort(false); void c.send({ type: "abort" }); }}>确认中止</button><button className="text-link" onClick={() => setAbort(false)}>取消</button></div>
        : <button className="text-link danger-text" disabled={blocked} onClick={() => setAbort(true)}><Square size={16} aria-hidden />中止本局</button>}</details>
    </section>}
  </div>;
}
