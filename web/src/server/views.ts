import { seerReports, recap } from "../game/engine";
import { requireRule } from "../game/errors";
import type { Action, PublicEvent } from "../game/types";
import type { Member, Room } from "./types";
import { defaultNarration, NARRATION_VERSION } from "../narration/plan";

export function epochId(room: Room) { return room.game?.id ?? room.lobbyId; }

// Only announced events can change the public roster, even after internal night resolution.
function announced(events: PublicEvent[]) {
  const dead = new Set<string>();
  const hunters = new Set<string>();
  for (const event of events) {
    if (event.type === "deaths") {
      event.playerIds.forEach((id) => dead.add(id));
      event.revealedHunters.forEach((id) => hunters.add(id));
    }
    if (event.type === "day_vote") {
      if (event.playerId) dead.add(event.playerId);
      if (event.revealedHunterId) hunters.add(event.revealedHunterId);
    }
    if (event.type === "hunter_reaction" && event.targetId) dead.add(event.targetId);
  }
  return { dead, hunters };
}

export function publicView(room: Room) {
  const game = room.game;
  const { dead, hunters } = announced(game?.publicEvents ?? []);
  return {
    roomId: room.id, epochId: epochId(room), windowId: room.flowId, revision: room.publicRevision,
    config: room.config, phase: game?.phase ?? "lobby", nightNo: game?.nightNo ?? 0,
    nightRole: game?.nightRole ?? null, paused: game?.paused ?? false, pauseReason: room.pauseReason,
    ...(game?.phase === "dawn" ? { sheriffElection: game.sheriffElection ?? null } : {}),
    narration: { ...(room.narration ?? defaultNarration()), version: room.narration?.version ?? NARRATION_VERSION },
    window: game?.window ? { openedAt: game.window.openedAt, deadline: game.window.deadline,
      remainingMs: game.window.remainingMs, ...(game.window.waiting ? { waiting: true } : {}) } : null,
    players: room.members.map(({ id, seat, name, ready, avatar }) => ({ id, seat, name, ...(avatar ? { avatar } : {}),
      ...(game ? { alive: !dead.has(id), revealedRole: hunters.has(id) ? "hunter" as const : null } : { ready }) })),
    ...(game?.phase === "end" && room.usage?.gameStartedAt != null
      ? { durationMs: Math.max(0, game.updatedAt - room.usage.gameStartedAt) } : {}),
    events: game?.publicEvents ?? [], winner: game?.winner ?? null, aborted: game?.aborted ?? false,
  };
}

export function privateView(room: Room, member: Member) {
  const game = room.game;
  const own = game?.players.find((p) => p.id === member.id);
  const events = announced(game?.publicEvents ?? []);
  const visibleAlive = !events.dead.has(member.id);
  const active = own?.alive && !game?.paused && game?.phase === "night_action" && own.role === game.nightRole;
  const prompted = !!game && !game.paused && room.narration?.promptedCueId === room.flowId;
  const nightPreview = prompted && game?.phase === "night_open" && own?.alive && own.role === game.nightRole
    && (own.role !== "witch" || game.witchPotions.save || game.witchPotions.poison);
  const hunterPreview = prompted && game?.phase === "hunter" && !!room.narration?.pending && game.pendingHunter?.playerId === member.id;
  const completed = game?.currentNight?.completedActorIds.includes(member.id) ?? false;
  const knowledge = game?.currentNight?.witchKnowledge;
  const accepted = game?.currentNight?.actions.find((a) => a.actorId === member.id) ?? null;
  const wolfLocked = own?.role === "werewolf" && game?.currentNight?.killLocked
    && game.currentNight.wolfConfirmations.includes(member.id);
  const shot = own?.role === "hunter" ? game?.publicEvents.find((event) => event.type === "hunter_reaction"
    && event.playerId === member.id) : undefined;
  const actionResult: { kind: Action["kind"] | "kill" | "shot"; targetId: string | null; nightNo: number } | null =
    shot?.type === "hunter_reaction" ? { kind: "shot", targetId: shot.targetId, nightNo: shot.nightNo }
      : wolfLocked ? { kind: "kill", targetId: game!.currentNight!.killTargetId, nightNo: game!.nightNo }
        : accepted ? { kind: accepted.kind, targetId: accepted.targetId, nightNo: game!.nightNo } : null;
  const result = {
    playerId: member.id, role: own?.role ?? null, alive: visibleAlive,
    // Preserve the v2 response shape without requiring legacy clients to confirm identity.
    acknowledged: own?.role != null,
    action: active && !completed && !(own?.role === "werewolf" && game!.currentNight!.killLocked) ? game!.nightRole : null,
    completed,
    ...(hunterPreview || nightPreview ? { previewAction: hunterPreview ? "hunter" as const : game!.nightRole } : {}),
    acceptedAction: accepted,
    ...(actionResult ? { actionResult } : {}),
    hunterReaction: game?.phase === "hunter" && !game.paused && !room.narration?.pending && game.pendingHunter?.playerId === member.id,
  };
  return {
    ...result,
    epochId: epochId(room), windowId: room.flowId,
    ...(own?.role === "guard" ? { previousGuardTargetId: game!.lastGuardTargetId } : {}),
    ...(own?.role === "seer" ? { reports: seerReports(game!, member.id) } : {}),
    ...(own?.role === "witch" && visibleAlive ? { witch: {
      saveRemaining: game!.witchPotions.save, poisonRemaining: game!.witchPotions.poison,
      canSeeWolfTarget: knowledge?.actorId === member.id || !!(nightPreview && game!.witchPotions.save),
      ...(knowledge?.actorId === member.id ? { wolfTargetId: knowledge.targetId }
        : nightPreview && game!.witchPotions.save ? { wolfTargetId: game!.currentNight!.killTargetId } : {}),
    },
      action: active && !completed && (game!.witchPotions.save || game!.witchPotions.poison) ? "witch" : null } : {}),
    ...(own?.role === "werewolf" ? { teammates: game!.players.filter((p) => p.role === "werewolf")
      .map((p) => ({ id: p.id, seat: p.seat, name: p.name, alive: !events.dead.has(p.id) })) } : {}),
    ...(own?.role === "werewolf" && visibleAlive ? {
      wolfHistory: game!.nights.filter((night) => night.killLocked).map((night) => ({ nightNo: night.number, targetId: night.killTargetId })),
      ...(active || nightPreview ? { wolves: { proposals: game!.currentNight!.wolfProposals,
        discussionPaused: false,
        confirmations: game!.currentNight!.wolfConfirmations, locked: game!.currentNight!.killLocked,
        consensusId: room.consensusId } } : {}),
    } : {}),
  };
}

export function hostView(room: Room, member: Member) {
  requireRule(member.id === room.hostId, "FORBIDDEN");
  return { playerId: member.id, epochId: epochId(room), windowId: room.flowId, narrationMode: room.narration?.mode ?? "text",
    canStart: !room.game && room.members.length === Object.values(room.config.roles).reduce((a, b) => a + b, 0)
      && room.members.every((p) => p.ready),
    canBeginNight: room.game?.phase === "reveal" && !room.game.paused && !room.narration?.pending,
    dayDraft: room.game?.phase === "day" ? room.game.dayDraft : null, draftId: room.draftId,
    cueId: room.game && ["night_open", "night_close", "dawn"].includes(room.game.phase)
      && !(room.game.phase === "dawn" && ["hands", "speech"].includes(room.game.sheriffElection ?? "")) ? room.flowId : null,
  };
}

export function recapView(room: Room, sessionHash: string, gameId: string, now: number) {
  const current = room.game?.id === gameId ? room.game : null;
  const archive = room.archives.find((item) => item.game.id === gameId && item.expiresAt > now);
  const members = current ? room.members : archive?.members;
  const member = members?.find((p) => p.sessionHash === sessionHash);
  requireRule(member, "FORBIDDEN");
  return recap(current ?? archive!.game, member.id);
}
