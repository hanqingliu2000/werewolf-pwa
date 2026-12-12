# prod1.1.0: A Quieter Table

English | [简体中文](prod1.1.0.zh-CN.md)

December 12, 2026 · Web package `1.1.0`

The art takes the spotlight when you reveal your role. During discussion, a small landscape sets the scene and the player list takes priority.

## What's new

- **Getting seated:** A shorter entry screen, clearer ready states and a progress bar. When everyone is ready, the host can deal directly from the lobby.
- **Private turns:** The first identity reveal turns over the card. Wolves can see proposals and the current lead, the Witch has illustrated potions, and Guards and Seers see previous targets or results. Confirmation buttons name the action and target.
- **At the table:** A compact day banner shows public night results. Tap the card back to reopen your private view. The two-column roster distinguishes your own seat and eliminated players.
- **Hosting:** The current task comes first. The day ballot keeps its draft, confirmation and publication steps. Broadcast settings collapse during play and ending a game early is under More.
- **After the game:** Separate victory scenes, elapsed time when available, and three recap views for roles, nights and public events.

## Compatibility and checks

No migration. Still 7–12 players, rules `werewolf-web-v1`, Qwen `host-zh-v8` and unchanged action windows. Reduced motion is respected. This GitHub release does not deploy the live site.

Local validation: production build, type checking, lint, 322 unit and contract tests, Chromium review scenes and identity privacy checks. No new full game, physical phone or production acceptance is claimed. The build flagged a Next.js security advisory; assess and patch before public deployment.
