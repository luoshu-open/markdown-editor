# MarkdownEditor 组件使用指南

## 📖 概述

`MarkdownEditor` 是一个基于 Milkdown/Crepe 的 React 组件，提供了完整的 Markdown 编辑功能，并暴露了丰富的 API 接口供外部调用。

## 🚀 快速开始

### 基本用法

```tsx
import React, { useRef } from 'react';
import { MarkdownEditor, MarkdownEditorRef } from './components/MarkdownEditor';

const App = () => {
  const editorRef = useRef<MarkdownEditorRef>(null);

  return (
    <MarkdownEditor
      ref={editorRef}
      initialContent="# Hello World"
      height="500px"
      onChange={(markdown) => console.log(markdown)}
    />
  );
};
```

## 🎛️ 组件 Props

### 配置属性 (MarkdownEditorConfig)

| 属性 | 类型 | 默认值 | 描述 |
|------|------|--------|------|
| `initialContent` | `string` | `''` | 初始内容 |
| `readonly` | `boolean` | `false` | 是否为只读模式 |
| `placeholder` | `string` | `'输入 / 唤起命令...'` | 占位符文本 |
| `showLoading` | `boolean` | `true` | 是否显示加载状态 |
| `className` | `string` | `''` | 自定义样式类名 |
| `style` | `CSSProperties` | `{}` | 自定义样式 |
| `height` | `string \| number` | `'auto'` | 编辑器高度 |
| `width` | `string \| number` | `'100%'` | 编辑器宽度 |

### 功能配置 (features)

| 属性 | 类型 | 默认值 | 描述 |
|------|------|--------|------|
| `codeHighlight` | `boolean` | `true` | 是否启用代码高亮 |
| `diagram` | `boolean` | `true` | 是否启用图表支持 |
| `slashMenu` | `boolean` | `true` | 是否启用斜杠菜单 |

### 事件回调 (MarkdownEditorEvents)

| 事件 | 类型 | 描述 |
|------|------|------|
| `onChange` | `(markdown: string) => void` | 内容变化时触发 |
| `onReady` | `(editor: MarkdownEditorRef) => void` | 编辑器就绪时触发 |
| `onDestroy` | `() => void` | 编辑器销毁时触发 |
| `onFocus` | `() => void` | 获得焦点时触发 |
| `onBlur` | `() => void` | 失去焦点时触发 |

## 🔧 API 接口 (MarkdownEditorRef)

### 内容操作

#### `getMarkdown(): string | undefined`
获取编辑器的 Markdown 内容。

```tsx
const content = editorRef.current?.getMarkdown();
```

#### `setMarkdown(markdown: string): void`
设置编辑器的 Markdown 内容。

```tsx
editorRef.current?.setMarkdown('# 新标题\n\n这是新内容。');
```

#### `clear(): void`
清空编辑器内容。

```tsx
editorRef.current?.clear();
```

### 文本操作

#### `insertText(text: string): void`
在当前光标位置插入文本。

```tsx
editorRef.current?.insertText('**加粗文本**');
```

#### `getSelectedText(): string`
获取当前选中的文本。

```tsx
const selected = editorRef.current?.getSelectedText();
```

### 编辑器控制

#### `setReadonly(readonly: boolean): void`
设置编辑器是否为只读模式。

```tsx
editorRef.current?.setReadonly(true); // 设为只读
```

#### `getReadonly(): boolean`
获取编辑器当前的只读状态。

```tsx
const isReadonly = editorRef.current?.getReadonly();
```

#### `focus(): void`
让编辑器获得焦点。

```tsx
editorRef.current?.focus();
```

#### `blur(): void`
让编辑器失去焦点。

```tsx
editorRef.current?.blur();
```

### 实例操作

#### `destroy(): void`
销毁编辑器实例。

```tsx
editorRef.current?.destroy();
```

#### `getCrepeInstance(): Crepe | null`
获取底层的 Crepe 实例。

```tsx
const crepe = editorRef.current?.getCrepeInstance();
```

## 💡 使用示例

### 完整功能示例

```tsx
import React, { useRef, useState } from 'react';
import { MarkdownEditor, MarkdownEditorRef } from './MarkdownEditor';

const Example = () => {
  const editorRef = useRef<MarkdownEditorRef>(null);
  const [content, setContent] = useState('');

  const handleSave = () => {
    const markdown = editorRef.current?.getMarkdown();
    if (markdown) {
      // 保存到服务器或本地存储
      console.log('保存内容:', markdown);
    }
  };

  const handleInsertTemplate = () => {
    const template = `# 模板标题\n\n## 内容\n\n- 项目 1\n- 项目 2`;
    editorRef.current?.setMarkdown(template);
  };

  const handleToggleReadonly = () => {
    const isReadonly = editorRef.current?.getReadonly();
    editorRef.current?.setReadonly(!isReadonly);
  };

  return (
    <div>
      <div style={{ marginBottom: '16px' }}>
        <button onClick={handleSave}>保存内容</button>
        <button onClick={handleInsertTemplate}>插入模板</button>
        <button onClick={handleToggleReadonly}>切换只读</button>
      </div>

      <MarkdownEditor
        ref={editorRef}
        initialContent="# 开始编写"
        height="400px"
        onChange={setContent}
        onReady={(editor) => console.log('编辑器就绪', editor)}
        features={{
          codeHighlight: true,
          diagram: true,
          slashMenu: true,
        }}
      />

      <div style={{ marginTop: '16px' }}>
        <p>字符数: {content.length}</p>
      </div>
    </div>
  );
};
```

### 集成到表单

```tsx
const FormExample = () => {
  const editorRef = useRef<MarkdownEditorRef>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const markdown = editorRef.current?.getMarkdown();

    // 提交表单数据
    const formData = {
      title: '文档标题',
      content: markdown,
      createdAt: new Date().toISOString()
    };

    console.log('提交数据:', formData);
  };

  return (
    <form onSubmit={handleSubmit}>
      <MarkdownEditor
        ref={editorRef}
        height="300px"
        required
      />
      <button type="submit">提交</button>
    </form>
  );
};
```

## 🎨 样式自定义

### CSS 变量

```css
.markdown-editor {
  --primary-color: #3370ff;
  --bg-color: #ffffff;
  --text-color: #1f2329;
  --border-color: #dee0e3;
}
```

### 自定义样式

```tsx
<MarkdownEditor
  className="my-custom-editor"
  style={{
    border: '2px solid #e1e5e9',
    borderRadius: '12px',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
  }}
  height="500px"
/>
```

## 🔌 依赖项

确保你的项目中已安装以下依赖：

```bash
npm install @milkdown/crepe @milkdown/react
```

## 📝 注意事项

1. **性能优化**: 对于大量内容，建议使用防抖处理 `onChange` 事件
2. **内存管理**: 组件卸载时会自动清理编辑器实例
3. **浏览器兼容性**: 支持现代浏览器 (Chrome 70+, Firefox 65+, Safari 12+)
4. **移动端**: 触摸设备上支持基本的编辑功能

## 🆘 常见问题

### Q: 如何设置初始内容？
A: 使用 `initialContent` 属性或 `setMarkdown()` 方法。

### Q: 如何监听内容变化？
A: 使用 `onChange` 回调或定时调用 `getMarkdown()`。

### Q: 如何禁用某些功能？
A: 通过 `features` 配置项控制功能开关。

### Q: 如何自定义样式？
A: 通过 `className` 和 `style` 属性，或修改 CSS 变量。