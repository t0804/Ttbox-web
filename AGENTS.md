# AGENTS.md



> 

> **Agent 指令**：每次开始对话时，必须先读取本文件了解项目上下文。完成开发任务后，如有以下变更，必须同步更新本文件：
> 
> - 新增/删除/重组目录结构
> - 新增/修改构建命令
> - 技术栈或架构变更
> - 插件注册信息变更
> - 待办事项状态变化
> - 新增开发约定或注意事项

## 项目定位

Ttbox 是一个跨平台桌面工具箱应用，基于插件架构，未来会同步发布 web 版本。目标是一份代码，同时支持 Electron 桌面端和 Web 端。

## 技术栈

- Vue 3 + TypeScript + Vite
- Electron（桌面端）+ electron-vite 构建
- Vue Router（hash 模式）
- pnpm 包管理

## 目录结构

```
├── electron/           # Electron 主进程和 preload
│   ├── main/index.ts   # 主进程入口，创建窗口
│   └── preload/index.ts # 预加载脚本，暴露少量 API
├── src/                # 共享的 Vue 应用代码
│   ├── components/     # 通用组件
│   │   └── Layout.vue  # 左右分栏布局（侧边栏导航 + 内容区）
│   ├── pages/          # 页面组件
│   │   ├── Toolbox.vue     # 工具箱页（插件网格）
│   │   ├── PluginView.vue  # 插件详情页
│   │   ├── Others.vue      # 其他（占位）
│   │   └── Settings.vue    # 设置（占位）
│   ├── plugins/        # 插件注册和工具函数
│   ├── utils/          # 工具函数
│   ├── router.ts       # 路由配置
│   ├── main.ts         # 应用入口
│   └── styles.css      # 全局样式
├── electron.vite.config.ts  # Electron 构建配置
├── vite.config.ts      # Web 构建配置
├── index.html          # HTML 入口
└── package.json
```

## 当前状态

- 左右分栏布局已完成（工具箱/其他/设置三个导航项）
- 已注册 9 个插件：JSON格式化、Base64/URL编解码、计算器、哈希计算、二维码生成、正则测试器、文本对比、时间戳转换、颜色选择器
- 插件系统已实现基础的注册和路由跳转
- Web 端构建配置已完成，可通过 `pnpm dev:web` 启动

## 构建命令

```bash
pnpm dev          # Electron 开发模式
pnpm build        # 构建 Electron 应用
pnpm build:win    # 打包 Windows 安装包

# Web 端
pnpm dev:web      # Web 开发服务器 (http://localhost:5173)
pnpm build:web    # 构建 Web 版本 (输出到 dist-web/)
pnpm preview:web  # 预览 Web 构建结果
```

## 开发约定

### 插件开发

1. 在 `src/plugins/` 下新建插件目录
2. 在 `src/plugins/index.ts` 中注册插件元信息
3. 插件组件放在 `src/pages/` 下

### 平台隔离原则

- `src/` 下的代码保持纯 Vue，不直接使用 Electron API
- 需要调用 Electron API 时，通过 preload 暴露的 `window.electronAPI` 访问
- 使用环境变量 `import.meta.env.VITE_PLATFORM` 区分平台
- Electron 专属功能需要做兼容处理，确保 web 端不报错

### 样式规范

- 使用 CSS 变量定义主题色（`--primary`、`--surface`、`--border` 等）
- 组件样式使用 `<style scoped>`

### 页面结构

- `Layout.vue` 左右分栏：左侧导航（180px）+ 右侧内容区
- 路由嵌套在 Layout 下，导航项通过 `useRoute().path` 判断高亮
- 新增导航分类：在 `navItems` 数组添加一项 + 新建页面 + 在 `router.ts` 添加路由

## 待办事项

- [x] 添加标准 Vite 配置支持 web 构建
- [x] 重构为左右分栏布局
- [ ] 路由适配 web 端（hash → history）
- [ ] 补充更多工具插件
- [ ] 实现插件的动态加载

## 未来优化方向

### 插件系统演进

当前采用**方案 A（纯前端硬编码）**：
- 插件列表写死在 `plugins/index.ts`
- 所有插件组件打包在前端，页面打开即全量加载
- 适合当前阶段：插件数量固定，自己控制内容

**可选的方案 B（后端驱动）**，后续有需求时考虑：
- 插件列表从后端 API 获取，前端动态渲染
- 支持后台增删插件，不用重新发版
- 适合场景：插件市场、用户可安装插件、插件频繁变动

### 代码优化

- 插件懒加载：将 `plugins/index.ts` 中的静态 import 改为动态 `() => import(...)`
- Vite 自动 code splitting，每个插件独立 chunk，按需加载

## 架构决策

### 前后端分离

- 前端（本仓库）：Vue 3 + Electron，纯前端应用
- 后端（独立仓库）：Python，独立项目，独立部署
- 前端通过 API 地址配置连接后端，部署时通过 `.env.production` 切换

### 多端部署策略

| 平台 | 构建产物 | 部署方式 |
|------|---------|---------|
| Electron 桌面端 | `release/` | 安装包分发 |
| Web 端 | `dist-web/` | 静态服务器 / CDN |
| 后端 API | Python 服务 | VPS / PaaS / Serverless |

### 构建产物（不提交 Git）

- `out/` — Electron 中间产物
- `dist-web/` — Web 构建产物
- `release/` — Electron 安装包
- `node_modules/` — 依赖

## 注意事项

- 不要在 `src/` 中使用 `require()`、`__dirname` 等 Node.js 专属 API
- 不要在 Vue 组件中直接 `import` electron 相关模块
- 新增 Electron 专属功能时，在 web 端需要有降级方案
