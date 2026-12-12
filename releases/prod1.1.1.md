# prod1.1.1: Security maintenance

English | [简体中文](prod1.1.1.zh-CN.md)

December 12, 2026 · Web package `1.1.1`

- Ships the [1.1 interface](prod1.1.0.md) with Next.js 16.4.6, React and React DOM 19.3.1, and Zod 4.6.7.
- Updates ESLint and typescript-eslint, including patched cross-spawn and minimatch dependencies. Both npm audits (all packages and production only) reported zero known findings at release time.
- Browser tests now wait for the public state to catch up after the text host acknowledges a cue.
- No change to game rules, action timers, voice assets, accounts, storage or retention. No database migration. Refresh between games to load the new interface.
