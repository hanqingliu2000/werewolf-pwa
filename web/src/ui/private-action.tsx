"use client";
import { useId, useState } from "react";
import { BookOpen, History, Check, Users, UserRound, X } from "lucide-react";
import { WolfTeam } from "./wolf-team";
import { IconButton, NextButton, SeatGrid, WindowCountdown } from "./components";
import { roleNames, roleRules } from "./content";
import { errorText } from "./api";
import type { RoomController } from "./use-room";
import type { PrivateRoom } from "./contracts";

export function PrivateAction({ controller: c, info, task }: { controller: RoomController; info: PrivateRoom; task: NonNullable<PrivateRoom["action"]> | "hunter" }) {
  const [target, setTarget] = useState<string | null | undefined>(undefined);
  const [choice, setChoice] = useState<"save" | "poison" | "pass" | null>(null);
  const [detail, setDetail] = useState<"rules" | "roster" | "reports" | "kills" | "team">("rules");
  const detailId = useId(); const detailTitle = useId();
  const view = c.view!;
  const seat = (id: string | null | undefined) => id ? `${view.players.find((p) => p.id === id)?.seat ?? "?"} 号` : "无目标";
  const disabled = (id: string) => (task === "seer" || task === "hunter") && id === info.playerId
    || task === "guard" && info.previousGuardTargetId === id;
  const working = c.busy || !!c.pending || view.paused;
  const preview = !!info.previewAction && !info.action && !info.hunterReaction;
  const ownProposal = info.wolves?.proposals[info.playerId];
  const wolfTarget = target ?? ownProposal;
  const liveWolves = info.teammates?.filter((p) => view.players.some((a) => a.id === p.id && (!("alive" in a) || a.alive))) ?? [];
  const title = task === "werewolf" ? "共同选择" : task === "witch" ? "今夜的药" : task === "guard" ? "选择守护" : task === "seer" ? "选择查验" : "最后一枪";
  const summary = task === "werewolf" ? wolfTarget == null ? "尚未选择" : `本人目标：${seat(wolfTarget)}`
    : target === undefined ? "尚未选择" : target === null ? "已选择放弃" : `${task === "witch" ? choice === "save" ? "解药" : "毒药" : "当前目标"}：${seat(target)}`;
  const votes = new Map<string, number>();
  for (const wolf of liveWolves) {
    const id = info.wolves?.proposals[wolf.id];
    if (id) votes.set(id, (votes.get(id) ?? 0) + 1);
  }
  const highest = Math.max(0, ...votes.values());
  const leaders = [...votes.keys()].filter(id => votes.get(id) === highest);
  const marker = (id: string) => {
    if (task === "guard" && id === info.previousGuardTargetId) return "上夜";
    if (task === "seer") {
      const report = info.reports?.find(r => r.targetId === id);
      if (report) return report.alignment === "wolf" ? "狼" : "好";
    }
    if (task === "werewolf") return [
      liveWolves.some(p => p.id === id) ? "狼" : "",
      votes.has(id) ? votes.get(id) + "票" : ""
    ].join("") || undefined;
  };
  const verb = task === "guard" ? "守护" : task === "seer" ? "查验" : task === "hunter" ? "开枪" : choice === "save" ? "解药" : "毒药";
  const actionLabel = target === undefined ? "确认行动" : target === null ? (task === "witch" ? "确认不用药" : task === "guard" ? "确认不守" : "确认放弃") : `${verb} · ${seat(target)}`;
  async function confirm() {
    if (preview) return;
    if (task === "werewolf" && info.wolves && wolfTarget != null) {
      if (wolfTarget !== ownProposal && !await c.send({ type: "wolf_propose", targetId: wolfTarget })) return;
      await c.send({ type: "wolf_confirm", consensusId: info.wolves.consensusId, targetId: wolfTarget });
      setTarget(undefined);
      return;
    }
    if (target === undefined) return;
    if (task === "guard" || task === "seer" || task === "hunter") await c.send({ type: task, targetId: target });
    if (task === "witch" && choice) await c.send({ type: "witch", choice, targetId: choice === "pass" ? null : target });
  }
  return <div className="private-task active-task single-screen" data-task={task} data-bottles={task === "witch" && choice !== "poison"}>
    <header className="action-heading"><div className="identity"><img src={`/art/${info.role}.webp`} alt="" width="36" height="48" /><div><span>{roleNames[info.role!]} · {view.self.seat} 号</span><h3>{title}</h3></div></div><div className="task-clock"><WindowCountdown view={view} receivedAt={c.receivedAt} compact /></div><IconButton icon={X} label="关闭面板" onClick={c.conceal} /></header>
    {!!c.error && <div className="action-notice" role="alert"><span>{errorText(c.error)}</span>{c.pending && <button className="button secondary" disabled={c.busy} onClick={() => void c.send()}>重试原请求</button>}</div>}
    <div className="action-content"><section className="action-options" aria-label="本轮行动状态">
      <div className="action-context"><div className="action-facts">
        {task === "witch" && info.witch ? <><div className="potion-status"><span>解药 <strong>{info.witch.saveRemaining ? "1" : "0"}</strong></span><span>毒药 <strong>{info.witch.poisonRemaining ? "1" : "0"}</strong></span></div><p className="knife-info">{info.witch.canSeeWolfTarget ? info.witch.wolfTargetId ? `本夜狼刀：${seat(info.witch.wolfTargetId)}` : "本夜空刀" : "本夜刀口不可见"}</p></>
          : task === "werewolf" ? <span>{info.wolves?.locked ? "已锁定" : `${info.wolves?.confirmations.length ?? 0} / ${liveWolves.length} 已投票`}</span>
            : task === "guard" && info.previousGuardTargetId ? <span>上一夜：{seat(info.previousGuardTargetId)}</span> : task === "seer" ? null : <span>{task === "hunter" ? "选择或放弃" : "本夜一次"}</span>}
      </div><div className="action-tools">{task === "werewolf" && <IconButton icon={UserRound} caption="队友" label="狼人队友" popoverTarget={detailId} onClick={() => setDetail("team")} />}<IconButton icon={BookOpen} caption="规则" label="角色规则" popoverTarget={detailId} onClick={() => setDetail("rules")} /><IconButton icon={Users} caption="名单" label="完整名单" popoverTarget={detailId} onClick={() => setDetail("roster")} />{task === "seer" && !!info.reports?.length && <IconButton icon={History} caption="查验" label="本人查验记录" popoverTarget={detailId} onClick={() => setDetail("reports")} />}{task === "werewolf" && <IconButton icon={History} caption="刀口" label="历次刀口目标" popoverTarget={detailId} onClick={() => setDetail("kills")} />}</div></div>
      {task === "werewolf" && info.wolves && <div className="wolf-proposals" data-count={liveWolves.length} aria-label="狼队投票与确认">{liveWolves.map((p) => <div key={p.id} data-self={p.id === info.playerId}><strong>{p.seat} →</strong><span>{Object.hasOwn(info.wolves!.proposals, p.id) ? info.wolves!.proposals[p.id] === null ? "空刀" : seat(info.wolves!.proposals[p.id]) : "未投票"}</span><span>{info.wolves!.confirmations.includes(p.id) ? <Check aria-label="已确认" size={16}/> : "待确认"}</span></div>)}</div>}
      {task === "witch" && info.witch && <div className="segments potion-choices"><button disabled={working || !info.witch.saveRemaining || !info.witch.wolfTargetId || (info.witch.wolfTargetId === info.playerId && view.nightNo !== 1)} aria-pressed={choice === "save"} onClick={() => { setChoice("save"); setTarget(info.witch!.wolfTargetId); }}><img src="/art/save.webp" alt="" />使用解药</button><button disabled={working || !info.witch.poisonRemaining} aria-pressed={choice === "poison"} onClick={() => { setChoice("poison"); setTarget(undefined); }}><img src="/art/poison.webp" alt="" />使用毒药</button><button disabled={working} aria-pressed={choice === "pass"} onClick={() => { setChoice("pass"); setTarget(null); }}>不用药</button></div>}
    </section><section className="action-board" aria-label="行动目标">
      {task !== "witch" || choice === "poison" ? <SeatGrid marker={marker} action players={view.players} mode="target" ownId={info.playerId} selected={task === "werewolf" ? wolfTarget : target} disabled={(id) => working || disabled(id) || !!info.wolves?.locked} onSelect={(id) => { if (task === "werewolf" && !preview) { setTarget(undefined); if (id) void c.send({ type: "wolf_propose", targetId: id }); } else setTarget(id); }} />
        : null}
    </section></div>
    <footer className="private-action-bar"><div className="selection-summary">{task === "werewolf" && leaders.length ? (leaders.length === 1 ? "暂时领先：" + seat(leaders[0]) : "当前平票") + " · " + highest + " 票" : summary}</div><div className={`action-buttons${["witch", "werewolf", "seer"].includes(task) ? " single" : ""}`}>
      {task === "werewolf" && info.wolves ? <NextButton disabled={working || preview || wolfTarget == null || info.wolves.locked || info.wolves.confirmations.includes(info.playerId)} busy={c.busy} onClick={() => void confirm()} aria-label="确认投票" aria-description={summary}>{info.wolves.confirmations.includes(info.playerId) ? "已确认" : "确认投票"}{wolfTarget && " · " + seat(wolfTarget)}</NextButton>
        : <>{(task === "guard" || task === "hunter") && <button className="pass-choice" aria-pressed={target === null} disabled={working} onClick={() => setTarget(null)}>{task === "guard" ? "本夜不守" : "放弃开枪"}</button>}<NextButton busy={c.busy} disabled={working || preview || target === undefined || (task === "witch" && !choice)} onClick={() => void confirm()} aria-label="确认行动" aria-description={actionLabel}>{actionLabel}</NextButton></>}
    </div></footer>
    <section id={detailId} popover="auto" className="private-detail" aria-labelledby={detailTitle}><div className="detail-heading"><h3 id={detailTitle}>{detail === "rules" ? "角色规则" : detail === "roster" ? "完整名单" : detail === "team" ? "狼人队友" : detail === "kills" ? "历次刀口目标" : "本人查验记录"}</h3><IconButton icon={X} label="关闭详情" popoverTarget={detailId} popoverTargetAction="hide" /></div>{detail === "team" ? <WolfTeam info={info} /> : detail === "rules" ? <p>{roleRules[info.role!]}</p> : detail === "roster" ? <ol className="full-roster">{view.players.map((p) => <li key={p.id}><strong>{p.seat} 号</strong><span>{p.name}</span></li>)}</ol> : detail === "kills" ? <section className="private-records">{info.wolfHistory?.length ? info.wolfHistory.map((r) => <div key={r.nightNo}><span>第 {r.nightNo} 夜</span><strong>{r.targetId ? seat(r.targetId) : "空刀"}</strong></div>) : <p>暂无历史刀口</p>}</section> : <section className="private-records"><h3>本人查验记录</h3>{info.reports?.map((r) => <div key={r.nightNo}><span>第 {r.nightNo} 夜</span><strong>{seat(r.targetId)}</strong><span>{r.alignment === "wolf" ? "狼人阵营" : "好人阵营"}</span></div>)}</section>}</section>
  </div>;
}
