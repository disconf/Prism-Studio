# Prism Studio — AI 多智能体应用生成工作台

> DeepWisdom ROOT 全栈岗位笔试 · Atoms Demo
>
> **在线体验（托管）**：https://prism-ai-studio.app.workbuddy.host/?sharecode=PSJFC3GFSN
>
> **在线体验（自有服务器）**：http://106.13.146.157/prism-studio/

用一句话描述想法，AI 智能体团队（Iris → Emma → Bob → Alex → Mike）像真正的开发团队一样分工协作，完成需求分析、功能设计、架构设计、编码与质量评审，最终交付一个**可运行、可交互、数据可持久化**的 Web 应用。

---

## 一、快速开始

```bash
npm install
npm run dev      # 默认 http://localhost:5173
```

构建与预览：

```bash
npm run build
npm run preview
```

无需任何 API Key、无需注册、无需后端服务——打开即用，数据全部保存在浏览器本地。

---

## 二、Demo 覆盖的能力

### 核心主流程（必答项）
1. **自然语言输入**：在输入框描述任意应用想法，或从 8 个示例想法中快速开始。
2. **多智能体协作可视化**：5 位 Agent 依次工作，每位都有真实的中间产物（需求洞察、用户故事、技术架构、代码统计、质量清单），并配执行日志流式输出。
3. **应用生成与预览**：右侧 iframe 沙箱中实时渲染生成的应用，可直接交互。
4. **持久化**：每个应用用独立命名空间写入 `localStorage`，刷新后数据不丢失。

### 延展 / 衍生能力（加分项）
- **对话式迭代修改**：生成后继续输入「改成绿色主题」「加个搜索功能」，引擎解析指令并生成新版本。
- **版本历史与回滚**：每次生成/修改都保存快照，可一键切换任意版本。
- **代码查看 / 复制 / 下载**：查看生成的完整单文件 HTML，可复制或下载为 `.html` 独立运行。
- **项目管理**：多项目列表、切换、删除，全部本地持久化。
- **可选真实 LLM 接入**：设置中填入 OpenAI 兼容接口即可让大模型直接生成应用，失败自动回退本地引擎。
- **主题系统**：6 套配色，可在 prompt 中指定或迭代切换。
- **响应式布局**：桌面三栏 / 移动端上下布局自适应。

### 已实现的应用类型（11 类模板）

| 类型 | 说明 | 关键交互 |
|------|------|----------|
| 任务待办 | 任务流管理 | 增删改查、优先级、筛选、统计 |
| 数据看板 | 实时指标面板 | SVG 折线图、环形图、事件流、时间范围切换 |
| 官网落地页 | SaaS 营销页 | 定价、FAQ、邮箱订阅收集 |
| 笔记应用 | 轻量笔记 | CRUD、标签、搜索、Markdown 预览 |
| 记账本 | 收支管理 | 分类统计、预算进度、图表 |
| 习惯打卡 | 习惯养成 | 周历打卡、连续天数、完成率 |
| 小游戏 | 2048 | 键盘/触摸操作、计分、最高分 |
| 番茄钟 | 专注计时 | SVG 倒计时环、时长预设、统计 |
| 聊天应用 | 多会话对话 | 会话切换、自动回复、表情 |
| 管理后台 | 通用 CRUD | 表格、增删改查、搜索、分页 |
| 计算器 | 表达式计算 | 键盘支持、历史记录 |

---

## 三、实现思路与关键取舍

### 架构

```
┌─────────────────────────────────────────────┐
│  React 前端工作台                             │
│  ├─ Sidebar      项目列表 / 切换              │
│  ├─ ChatPanel    对话 + AgentPipeline 可视化   │
│  └─ PreviewPane  iframe 预览 / 代码 / 版本     │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│  生成引擎 (src/engine)                        │
│  ├─ intent.js      意图解析（关键词 + 规则）   │
│  ├─ agents.js      多智能体编排（异步流水线）  │
│  ├─ generator.js   模板注册表 → HTML          │
│  ├─ templates/*    11 类应用模板（自包含）     │
│  ├─ store.js       项目 / 版本持久化          │
│  └─ llm.js         可选 LLM 适配器（回退机制） │
└─────────────────────────────────────────────┘
```

### 关键取舍

1. **模板引擎优先，LLM 可选**：笔试强调「如何借助 AI 快速把想法变成可运行原型」，而非「是否用 Atoms 做 Atoms」。选择**确定性模板引擎**作为核心——零配置、离线可用、结果稳定可复现、评审无需 API Key 即可完整体验；同时保留 OpenAI 兼容接口作为可选增强，形成「LLM 优先、失败回退模板」的健壮链路。这是稳定性与体验确定性的权衡。

2. **单文件 HTML + iframe srcDoc**：生成的应用是自包含的 HTML（内联 CSS/JS、零外部依赖），用 `sandbox` iframe 渲染。好处是天然隔离、可独立下载运行、便于持久化；代价是无法做真正的后端，因此数据层用 `localStorage` 满足「持久化不限技术方案」的要求。

3. **Agent 产出真实而非占位**：每个 Agent 的中间产物都由 spec 真实计算得出（如置信度由关键词命中数推导、代码行数由实际生成结果统计），避免「假流水线」。

4. **零依赖运行时**：除 React 外不引入 UI 库、图表库，所有图标用 emoji/CSS/SVG，减少供应链风险与部署体积。

---

## 四、当前完成度

| 维度 | 状态 |
|------|------|
| 真实交互 | ✅ 11 类应用均可交互 |
| 数据持久化 | ✅ localStorage，应用与工作台双层 |
| 基本使用流程 | ✅ 输入 → 协作 → 生成 → 预览 → 迭代 |
| 延展能力 | ✅ 迭代、版本、代码导出、项目管理、可选 LLM |
| 在线可测试链接 | ✅ 已部署 |
| 源码 | ✅ 本仓库 |

**未做 / 简化项（诚实说明）**：
- 数据持久化使用 `localStorage` 而非云数据库——笔试明确「不限技术方案」，且这样保证零配置可复现。
- 意图解析是关键词规则而非语义模型——对覆盖的 11 类模板准确稳定，超出范围会回退到通用 CRUD 模板。
- Agent 协作是前端编排模拟，未接入真实多智能体后端；但每个 Agent 的产出是真实计算的。

---

## 五、如果继续投入时间的扩展优先级

1. **P0 — 真实模型驱动意图解析**：把 `intent.js` 的关键词规则替换为 LLM function-calling，让任意自然语言都能映射到应用规格，并让 Agent 产出真实推理内容。
2. **P1 — 云端后端**：接入云数据库与对象存储，支持多设备同步、分享链接、真实用户登录（对应 Atoms Cloud 能力）。
3. **P1 — 生成质量**：让 LLM 直接产出完整应用代码（已在 `llm.js` 预留接口），并加入多模型 Race Mode 择优。
4. **P2 — 可视化编辑器**：在预览上叠加点击选区 + 属性面板，实现所见即所得的样式编辑（对应 Atoms Visual Editor）。
5. **P2 — 代码分包与导出**：把单文件 HTML 拆成多文件工程，支持导出为可 push 的 Git 仓库结构。

---

## 六、项目结构

```
prism-studio/
├── index.html
├── package.json
├── vite.config.js
├── src/
│   ├── main.jsx
│   ├── App.jsx                 主界面与状态编排
│   ├── styles.css              工作台样式
│   ├── components/
│   │   ├── Sidebar.jsx
│   │   └── AgentPipeline.jsx
│   └── engine/
│       ├── intent.js           意图解析 + 迭代指令解析
│       ├── agents.js           多智能体编排
│       ├── generator.js        模板注册表
│       ├── store.js            持久化
│       ├── llm.js              可选 LLM 适配器
│       └── templates/
│           ├── base.js         HTML 组装 / 公共样式 / 存储工具
│           ├── productivity.js 待办 / 记账 / 笔记 / 习惯
│           ├── business.js     看板 / 落地页 / 管理后台
│           ├── misc.js         聊天 / 计算器
│           └── game.js         2048 / 番茄钟
└── tests/
    ├── verify-engine.mjs       模板引擎自检（11/11 通过）
    └── screenshot.mjs          浏览器渲染 + 交互验证
```

## 七、验证

```bash
npm run build              # 构建通过
node tests/verify-engine.mjs   # 11 类模板自检：11/11 通过
node tests/screenshot.mjs      # 浏览器端：渲染、添加任务交互、迭代版本，0 报错
```

---

## 八、自有服务器部署说明

部署在 `106.13.146.157` 的 80 端口子路径：`http://106.13.146.157/prism-studio/`

环境特点：80/443 由生产容器 `kms-nginx` 占用（宿主机 nginx 未启用），同机还有 kms/ai-store 等多个生产服务。因此采用**不重启任何容器**的方案：

- **nginx 配置**：`/opt/kms/deploy/prod/nginx/conf.d/prism.conf`，用 `server_name 106.13.146.157` 精确匹配，避开 default_server 的 301 跳转；`location /prism-studio/` 用 `alias` 指向容器内静态目录。
- **静态文件**：容器内 `/usr/share/nginx/html/prism-studio/`（由 `docker cp` 写入）；宿主机副本 `/opt/kms/deploy/prod/prism-studio/dist/`。
- **生效方式**：`docker exec kms-nginx nginx -s reload`（不重启容器，生产服务零中断）。
- **容器重建后恢复**：执行 `bash /opt/kms/deploy/prod/prism-studio/restore.sh`（重新复制文件 + 校验 + reload）。nginx 配置文件本身在挂载目录，容器重建不丢；只有容器内静态文件需要恢复。

---

## 九、WorkBuddy 托管链接部署说明

托管链接：https://prism-ai-studio.app.workbuddy.host/?sharecode=PSJFC3GFSN

托管沙箱复用旧 `node_modules`，只用 Windows 平台的 rollup 原生二进制，Vite 启动会因缺 `@rollup/rollup-linux-x64-gnu` 失败。因此托管端**不走 Node/Vite dev server**，改为纯静态托管：

- 构建产物放在 `static-site/`（`npm run build` 后执行 `cp -r dist/. static-site/`），相对路径资源可直接静态服务。
- 发布参数：`language: static`，`startCmd: python3 -m http.server 3000 --bind 0.0.0.0 --directory static-site`，`entryHtml: static-site/index.html`。端口写 3000（沙箱固定端口，`$PORT` 在该环境未展开）。
- `package-lock.json` 已移除并加入 `.gitignore`，避免平台相关 lock 污染其他环境安装。

更新托管内容：本地 `npm run build` → 同步 `dist/.` 到 `static-site/` → 用上述参数重新发布。

---

*Built for DeepWisdom ROOT · AI Native Full-stack Engineer 笔试*
