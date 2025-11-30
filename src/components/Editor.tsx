import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import { Crepe } from '@milkdown/crepe';
import { listener, listenerCtx } from '@milkdown/plugin-listener';
import { prism, prismConfig } from '@milkdown/plugin-prism';
import { $inputRule } from '@milkdown/utils';
import { InputRule } from '@milkdown/prose/inputrules';
import { diagram } from '@milkdown/plugin-diagram';
import { diagramView } from './DiagramView';
import { editorViewCtx, prosePluginsCtx, parserCtx, schemaCtx } from '@milkdown/core';
import { Plugin, PluginKey } from '@milkdown/prose/state';
import { SlashMenu } from './SlashMenu';

import '@milkdown/crepe/theme/common/style.css';
import '@milkdown/crepe/theme/frame.css';

import markdown from 'refractor/markdown';
import css from 'refractor/css';
import javascript from 'refractor/javascript';
import typescript from 'refractor/typescript';
import jsx from 'refractor/jsx';
import tsx from 'refractor/tsx';
import json from 'refractor/json';
import bash from 'refractor/bash';
import python from 'refractor/python';
import java from 'refractor/java';
import go from 'refractor/go';
import rust from 'refractor/rust';

const DEFAULT_CONTENT = `# Markdown 全语法测试

## 基础格式

**粗体文本** 和 *斜体文本* 以及 ~~删除线~~。
行内代码 \`const x = 1\` 样式演示。
[这是一个链接](https://www.google.com)。

## 引用块

> 这是一段引用文本。
> 支持多行引用。
>> 支持嵌套引用。

## 列表

### 无序列表
- 项目 A
- 项目 B
  - 子项目 B.1
  - 子项目 B.2

### 有序列表
1. 第一步
2. 第二步
3. 第三步

### 任务列表
- [x] 已完成任务
- [ ] 待办任务 A
- [ ] 待办任务 B

## 表格 (GFM)

| 功能 | 状态 | 备注 |
| :--- | :---: | ---: |
| 实时预览 | ✅ | 支持 |
| 代码高亮 | ✅ | 集成 Prism |
| Slash 命令 | ✅ | Crepe 集成 |
| Tooltip 菜单 | ✅ | Crepe 集成 |

## 代码块

\`\`\`typescript
interface User {
  id: number;
  name: string;
}

function sayHello(user: User) {
  console.log(\`Hello, \${user.name}!\`);
}
\`\`\`

## 交互功能

- 选中文字可弹出 **格式菜单**
- 输入 \`/\` 可唤起 **命令菜单**
`;

export interface EditorRef {
  getMarkdown: () => string | undefined;
  setMarkdown: (markdown: string) => void;
}

export const MilkdownEditor = forwardRef<EditorRef>((_props, ref) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const crepeRef = useRef<Crepe | null>(null);
  const [loading, setLoading] = useState(true);

  // Custom Slash Menu State
  const [slashMenuState, setSlashMenuState] = useState<{
    opened: boolean;
    position: { top: number; left: number } | null;
    filter: string;
  }>({ opened: false, position: null, filter: '' });

  const [ctx, setCtx] = useState<any>(null);

  useEffect(() => {
    if (!editorRef.current || crepeRef.current) return;

    const crepe = new Crepe({
      root: editorRef.current,
      defaultValue: DEFAULT_CONTENT,
      features: {
        [Crepe.Feature.CodeMirror]: false,
        [Crepe.Feature.Latex]: false, // LaTeX 需要 CodeMirror，禁用 LaTeX
      },
      featureConfigs: {
        [Crepe.Feature.BlockEdit]: {
          // Custom buildMenu to ensure we don't rely on default one,
          // though we are hiding it via CSS anyway.
          // We keep the group definitions so Block Handle still works if needed.
          // But for Slash Menu, we override the triggering via our plugin.
          // Note: Crepe might still try to show its menu on '/', 
          // so CSS hiding is crucial.
           buildMenu: () => {
             // We can keep the default items for the Block Handle menu (click on handle)
             // But we want to make sure our custom slash menu takes precedence for '/'
           }
        },
        [Crepe.Feature.Placeholder]: {
          text: '输入 / 唤起命令，或输入内容...',
        },
      },
    });

    const slashInputRule = $inputRule(() => 
      new InputRule(/^(、)$/, (state, _match, start, end) => {
        return state.tr.insertText('/', start, end);
      })
    );

    // Custom Plugin to detect '/' and trigger our React Slash Menu
    const customSlashPlugin = new Plugin({
      key: new PluginKey('custom-slash-menu'),
      view: () => ({
        update: (view) => {
          const { state } = view;
          const { selection } = state;
          const { $from } = selection;

          if (!selection.empty) {
            setSlashMenuState(prev => (prev.opened ? { ...prev, opened: false } : prev));
            return;
          }

          // Get text in current block before cursor
          const parent = $from.parent;
          const textBefore = parent.textBetween(0, $from.parentOffset, null, '\ufffc');

          // Regex to match '/' at the end of text, preceded by space or start of line
          // Captures the query string after '/'
          const match = textBefore.match(/(?:^|\s)\/([^/\s]*)$/);

          if (match) {
            const matchText = match[0];
            const query = match[1];
            
            // Calculate the position of '/'
            // match.index is the start of the match.
            // If match starts with space, '/' is at match.index + 1
            const offset = matchText.startsWith(' ') ? 1 : 0;
            const slashIndex = match.index! + offset;
            const slashPos = $from.start() + slashIndex;

            const coords = view.coordsAtPos(slashPos);
            
            setSlashMenuState({
              opened: true,
              position: { top: coords.bottom + 5, left: coords.left },
              filter: query
            });
          } else {
             setSlashMenuState(prev => (prev.opened ? { ...prev, opened: false } : prev));
          }
        }
      })
    });

    crepe.editor
      .config((ctx) => {
        ctx.get(listenerCtx).markdownUpdated((_ctx, _markdown) => {
          // console.log(markdown);
        });
        
        // Register our custom slash plugin
        ctx.update(prosePluginsCtx, (prev) => [...prev, customSlashPlugin]);
      })
      .use(listener)
      .use(prism)
      .use(slashInputRule)
      .use(diagram.filter(_plugin => true)) 
      .use(diagramView)
      .config((ctx) => {
         ctx.update(prismConfig.key, (prev) => ({
           ...prev,
           configureRefractor: (refractor: any) => {
             refractor.register(markdown);
             refractor.register(css);
             refractor.register(javascript);
             refractor.register(typescript);
             refractor.register(jsx);
             refractor.register(tsx);
             refractor.register(json);
             refractor.register(bash);
             refractor.register(python);
             refractor.register(java);
             refractor.register(go);
             refractor.register(rust);
           },
         }));
      });

    crepe.create().then(() => {
      crepeRef.current = crepe;
      setCtx(crepe.editor.ctx);
      setLoading(false);
      
      // We still use MutationObserver for tooltips if needed, 
      // but I'll keep the tooltip logic as it was requested to "keep existing features"
      // and tooltips for toolbar seem to be a fix added by user.
      
      const injectTooltips = () => {
        const toolbar = document.querySelector('.milkdown-toolbar');
        if (!toolbar) return;

        const items = toolbar.querySelectorAll('.toolbar-item');
        items.forEach((item) => {
          if (item.hasAttribute('data-title')) return;
          const html = item.innerHTML;
          if (html.includes('M8.85')) item.setAttribute('data-title', '粗体');
          else if (html.includes('M6.29')) item.setAttribute('data-title', '斜体');
          else if (html.includes('M3.25')) item.setAttribute('data-title', '删除线');
          else if (html.includes('M9.4')) item.setAttribute('data-title', '行内代码');
          else if (html.includes('M17.03')) item.setAttribute('data-title', '链接');
          else if (html.includes('M7 19')) item.setAttribute('data-title', '数学公式');
        });
      };

      injectTooltips();
      const observer = new MutationObserver(() => injectTooltips());
      observer.observe(document.body, { 
        childList: true, 
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'class', 'data-show'] 
      });
      (crepeRef.current as any).__observer = observer;
    });

    return () => {
      if (crepeRef.current) {
        if ((crepeRef.current as any).__observer) {
          (crepeRef.current as any).__observer.disconnect();
        }
        crepeRef.current.destroy();
        crepeRef.current = null;
      }
    };
  }, []);

  // Expose methods via ref
  useImperativeHandle(ref, () => ({
    getMarkdown: () => {
      if (crepeRef.current) {
        return crepeRef.current.getMarkdown();
      }
      return undefined;
    },
    setMarkdown: (markdown: string) => {
      if (crepeRef.current) {
        try {
          // 尝试使用Crepe的editor实例设置内容
          crepeRef.current.editor.action((ctx) => {
            const view = ctx.get(editorViewCtx);
            const schema = ctx.get(schemaCtx);

            if (view && schema) {
              // 尝试直接使用ProseMirror的API
              const parser = ctx.get(parserCtx);
              if (parser) {
                const doc = parser(markdown);
                if (doc) {
                  const tr = view.state.tr.replaceWith(0, view.state.doc.content.size, doc.content);
                  view.dispatch(tr);
                }
              }
            }
          });
        } catch (error) {
          console.error('Failed to set markdown:', error);
          // 作为备选方案，可以尝试重新创建编辑器
          console.warn('Could not set markdown content programmatically');
        }
      }
    }
  }), []);

  return (
    <div className="editor-container">
      {/* Hide the default Milkdown/Crepe slash menu */}
      <style>{`.milkdown-slash-menu { display: none !important; }`}</style>
      
      {loading && (
        <div className="loading-state">
          正在初始化编辑器资源...
        </div>
      )}
      <div ref={editorRef} style={{ display: loading ? 'none' : 'block' }} />
      
      <SlashMenu
        view={ctx?.get(editorViewCtx)}
        ctx={ctx}
        opened={slashMenuState.opened}
        position={slashMenuState.position}
        filter={slashMenuState.filter}
        onClose={() => setSlashMenuState(prev => ({ ...prev, opened: false }))}
      />
    </div>
  );
});

MilkdownEditor.displayName = 'MilkdownEditor';

export { MilkdownEditor as Editor };
