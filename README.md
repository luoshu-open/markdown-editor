# Markdown Editor (WYSIWYG)

这是一个基于 React + Milkdown 的现代化所见即所得 Markdown 编辑器，旨在提供类似飞书文档、Notion 的流畅编辑体验。

## 特性

- **所见即所得 (WYSIWYG)**: 实时预览 Markdown 渲染效果，无需左右分栏。
- **生产级内核**: 基于 Prosemirror 和 Milkdown 构建，稳定可靠。
- **GFM 支持**: 完美支持表格、任务列表、引用块、代码块等 GitHub Flavored Markdown 语法。
- **代码高亮**: 集成 Prism 对代码块进行语法高亮。
- **现代化 UI**: 仿飞书/Notion 的极简主义设计风格。

## 技术栈

- **React 18**
- **TypeScript**
- **Vite**
- **Milkdown v7** (Prosemirror wrapper)

## 快速开始

1. 安装依赖:
   ```bash
   npm install
   ```

2. 启动开发服务器:
   ```bash
   npm run dev
   ```

3. 构建生产版本:
   ```bash
   npm run build
   ```

## 扩展指南

项目采用了模块化架构，你可以轻松添加更多插件：

- **Slash 命令**: 可以重新配置 `@milkdown/plugin-slash` 实现 `/` 唤起菜单。
- **协作**: 集成 `yjs` 和 `@milkdown/plugin-collab` 实现多人实时协作。
- **数学公式**: 添加 `@milkdown/plugin-math` 支持 LaTeX 公式。

