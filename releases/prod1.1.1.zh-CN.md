# prod1.1.1：安全维护

[English](prod1.1.1.md) | 简体中文

2026 年 12 月 12 日 · 网页包 `1.1.1`

- 在 [1.1 界面](prod1.1.0.zh-CN.md) 基础上，将 Next.js 升级至 16.4.6，React 和 React DOM 升至 19.3.1，Zod 升至 4.6.7。
- 更新 ESLint、typescript-eslint 以及间接依赖 cross-spawn 和 minimatch。发布时完整依赖和生产依赖的 npm 审计均为零项已知问题。
- 文字主持确认指令后，浏览器测试会等到公开状态同步再判断阶段。
- 规则、行动时限、语音、会话、存储和保留期限不变，无需数据库迁移。建议在两局之间刷新网页加载新版。

## 部署验收

[werewolf-web-v2.vercel.app](https://werewolf-web-v2.vercel.app/) · `f916bfd` · `dpl_HQ6ui55aaD7yrPwWNhguFWzxsVA4`

本地 Chromium 七人文字局完成至重开。候选与正式站均通过接口和七会话语音冒烟验证，覆盖刷新、试音、发牌和首次行动，随后主动中止。已清理四个 QA 房间。未进行线上完整局或手机真机验收。
