import React, { useRef, useState } from 'react';
import { MarkdownEditor, MarkdownEditorRef } from './MarkdownEditor';

const MarkdownEditorExample: React.FC = () => {
  const editorRef = useRef<MarkdownEditorRef>(null);
  const [wordCount, setWordCount] = useState<number>(0);
  const [isReadonly, setIsReadonly] = useState<boolean>(false);

  // 初始内容
  const initialMarkdown = `# Markdown 编辑器示例

这是一个功能完整的 **Markdown 编辑器**，支持以下特性：

## 🎯 核心功能

- ✅ **实时预览** - 所见即所得的编辑体验
- ✅ **语法高亮** - 支持多种编程语言
- ✅ **斜杠命令** - 输入 \`/\` 快速插入内容
- ✅ **图表支持** - 支持 Mermaid 图表

## 🔧 编辑器控制

### API 方法调用示例

\`\`\`typescript
// 获取内容
const markdown = editorRef.current?.getMarkdown();

// 设置内容
editorRef.current?.setMarkdown('# 新标题');

// 清空内容
editorRef.current?.clear();

// 插入文本
editorRef.current?.insertText('**插入的文本**');

// 设置只读模式
editorRef.current?.setReadonly(true);
\`\`\`

## 📝 使用示例

### 有序列表

1. 第一项
2. 第二项
3. 第三项

### 任务列表

- [x] 已完成的任务
- [ ] 待完成的任务
- [ ] 另一个待办事项

### 引用块

> 这是一段引用文本，可以用来强调重要的内容或者引用其他来源。

### 代码示例

\`\`\`javascript
function sayHello(name) {
  console.log(\`Hello, \${name}!\`);
}

sayHello('World');
\`\`\`

---

**开始编辑这段内容，然后使用上方按钮测试编辑器的API功能吧！** 🚀`;

  // 处理内容变化
  const handleChange = (markdown: string) => {
    // 简单的字数统计
    const textContent = markdown.replace(/[#*`\[\]()_~>\\]/g, '').replace(/\s+/g, ' ').trim();
    setWordCount(textContent.length);
  };

  // 处理编辑器就绪
  const handleReady = (editor: MarkdownEditorRef) => {
    console.log('编辑器已就绪', editor);
  };

  // API 方法示例
  const handleGetContent = () => {
    const markdown = editorRef.current?.getMarkdown();
    if (markdown) {
      navigator.clipboard.writeText(markdown).then(() => {
        alert('内容已复制到剪贴板！');
      });
    }
  };

  const handleSetContent = () => {
    const testContent = `# 新设置的内容

这是通过 \`setMarkdown()\` 方法设置的内容。

## 🎉 功能演示

- **粗体文本**
- *斜体文本*
- ~~删除线文本~

\`\`\`javascript
console.log('Hello, API!');
\`\`\`

> 通过API设置内容成功！
`;
    editorRef.current?.setMarkdown(testContent);
  };

  const handleClearContent = () => {
    if (confirm('确定要清空所有内容吗？')) {
      editorRef.current?.clear();
    }
  };

  const handleInsertText = () => {
    editorRef.current?.insertText('\n\n**这是一段通过API插入的文本** ✨\n\n');
  };

  const handleGetSelectedText = () => {
    const selectedText = editorRef.current?.getSelectedText();
    if (selectedText) {
      alert(`选中的文本：${selectedText}`);
    } else {
      alert('请先选择一些文本');
    }
  };

  const toggleReadonly = () => {
    const newReadonly = !isReadonly;
    setIsReadonly(newReadonly);
    editorRef.current?.setReadonly(newReadonly);
  };

  const handleFocus = () => {
    editorRef.current?.focus();
  };

  const handleBlur = () => {
    editorRef.current?.blur();
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* 控制面板 */}
      <div style={{
        backgroundColor: '#fff',
        borderBottom: '1px solid #dee0e3',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        flexShrink: 0
      }}>
        {/* 标题和统计信息 */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '600' }}>
            Markdown 编辑器 API 示例
          </h2>
          <div style={{
            display: 'flex',
            gap: '16px',
            fontSize: '14px',
            color: '#666'
          }}>
            <span>字符数: {wordCount}</span>
            <span>模式: {isReadonly ? '只读' : '编辑'}</span>
          </div>
        </div>

        {/* 按钮组 */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px'
        }}>
          {/* 内容操作 */}
          <div style={{
            display: 'flex',
            gap: '8px',
            alignItems: 'center',
            marginRight: '16px'
          }}>
            <span style={{ fontSize: '12px', color: '#999', fontWeight: '600' }}>内容:</span>
            <button
              onClick={handleGetContent}
              style={{
                padding: '6px 12px',
                border: '1px solid #dee0e3',
                backgroundColor: '#fff',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              获取内容
            </button>
            <button
              onClick={handleSetContent}
              style={{
                padding: '6px 12px',
                border: '1px solid #dee0e3',
                backgroundColor: '#fff',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              设置示例内容
            </button>
            <button
              onClick={handleClearContent}
              style={{
                padding: '6px 12px',
                border: '1px solid #dee0e3',
                backgroundColor: '#fff',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              清空内容
            </button>
          </div>

          {/* 文本操作 */}
          <div style={{
            display: 'flex',
            gap: '8px',
            alignItems: 'center',
            marginRight: '16px'
          }}>
            <span style={{ fontSize: '12px', color: '#999', fontWeight: '600' }}>文本:</span>
            <button
              onClick={handleInsertText}
              style={{
                padding: '6px 12px',
                border: '1px solid #dee0e3',
                backgroundColor: '#fff',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              插入文本
            </button>
            <button
              onClick={handleGetSelectedText}
              style={{
                padding: '6px 12px',
                border: '1px solid #dee0e3',
                backgroundColor: '#fff',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              获取选中
            </button>
          </div>

          {/* 编辑器控制 */}
          <div style={{
            display: 'flex',
            gap: '8px',
            alignItems: 'center',
            marginRight: '16px'
          }}>
            <span style={{ fontSize: '12px', color: '#999', fontWeight: '600' }}>控制:</span>
            <button
              onClick={toggleReadonly}
              style={{
                padding: '6px 12px',
                border: `1px solid ${isReadonly ? '#22c55e' : '#dee0e3'}`,
                backgroundColor: isReadonly ? '#22c55e' : '#fff',
                color: isReadonly ? '#fff' : '#333',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              {isReadonly ? '编辑模式' : '只读模式'}
            </button>
            <button
              onClick={handleFocus}
              style={{
                padding: '6px 12px',
                border: '1px solid #dee0e3',
                backgroundColor: '#fff',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              聚焦
            </button>
            <button
              onClick={handleBlur}
              style={{
                padding: '6px 12px',
                border: '1px solid #dee0e3',
                backgroundColor: '#fff',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              失焦
            </button>
          </div>
        </div>
      </div>

      {/* 编辑器容器 */}
      <div style={{
        flex: 1,
        backgroundColor: '#f5f6f7',
        padding: '24px',
        overflow: 'auto'
      }}>
        <div style={{
          backgroundColor: '#fff',
          borderRadius: '8px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          height: '100%',
          padding: '48px 120px',
          boxSizing: 'border-box'
        }}>
          <MarkdownEditor
            ref={editorRef}
            initialContent={initialMarkdown}
            placeholder="开始编写你的 Markdown 内容..."
            height="100%"
            onChange={handleChange}
            onReady={handleReady}
            features={{
              codeHighlight: true,
              diagram: true,
              slashMenu: true,
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default MarkdownEditorExample;