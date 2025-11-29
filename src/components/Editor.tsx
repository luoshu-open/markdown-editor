import React, { useEffect, useRef, useState } from 'react';
import { Crepe } from '@milkdown/crepe';
import { listener, listenerCtx } from '@milkdown/plugin-listener';
import { prism, prismConfig } from '@milkdown/plugin-prism';
import { $inputRule } from '@milkdown/utils';
import { InputRule } from '@milkdown/prose/inputrules';
// 移除 insertDiagramCommand 的引入，改用自己重写的 diagram 插件
import { diagram, insertDiagramCommand } from '@milkdown/plugin-diagram';
import { diagramView } from './DiagramView';
import { commandsCtx } from '@milkdown/core';
import { clearTextInCurrentBlockCommand } from '@milkdown/preset-commonmark';

// 引入 Crepe 的样式
import '@milkdown/crepe/theme/common/style.css';
import '@milkdown/crepe/theme/frame.css';

// 导入常用语言的高亮规则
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

export const MilkdownEditor: React.FC = () => {
  const editorRef = useRef<HTMLDivElement>(null);
  const crepeRef = useRef<Crepe | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!editorRef.current || crepeRef.current) return;

    const crepe = new Crepe({
      root: editorRef.current,
      defaultValue: DEFAULT_CONTENT,
      // @ts-ignore
      feature: {
        [Crepe.Feature.CodeMirror]: false,
      },
      featureConfigs: {
        [Crepe.Feature.BlockEdit]: {
          textGroup: {
            label: '基础',
            text: { label: '文本' },
            h1: { label: '一级标题' },
            h2: { label: '二级标题' },
            h3: { label: '三级标题' },
            h4: { label: '四级标题' },
            h5: { label: '五级标题' },
            h6: { label: '六级标题' },
            quote: { label: '引用' },
            divider: { label: '分割线' },
          },
          listGroup: {
            label: '列表',
            bulletList: { label: '无序列表' },
            orderedList: { label: '有序列表' },
            taskList: { label: '任务列表' },
          },
          advancedGroup: {
            label: '高级',
            image: { label: '图片' },
            codeBlock: { label: '代码块' },
            table: { label: '表格' },
            math: { label: '数学公式' },
          },
          buildMenu: (builder) => {
            const advancedGroup = builder.getGroup('advanced');
            if (advancedGroup) {
              advancedGroup.addItem('mermaid', {
                label: 'Mermaid 图表',
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18.7 8l-5.1 5.2-2.8-2.7L7 14.3"/></svg>',
                onRun: (ctx) => {
                  const commands = ctx.get(commandsCtx);
                  commands.call(clearTextInCurrentBlockCommand.key);
                  commands.call(insertDiagramCommand.key);
                }
              });
            }
          },
        },
        [Crepe.Feature.Placeholder]: {
          text: '输入 / 唤起命令，或输入内容...',
        },
      },
    });

    // 配置插件
    const slashInputRule = $inputRule(() => 
      new InputRule(/^(、)$/, (state, _match, start, end) => {
        return state.tr.insertText('/', start, end);
      })
    );

    crepe.editor
      .config((ctx) => {
        ctx.get(listenerCtx).markdownUpdated((_ctx, _markdown) => {
          // console.log(markdown);
        });
      })
      .use(listener)
      .use(prism) // 显式加载 Prism 插件
      .use(slashInputRule) // 支持中文顿号唤起 Slash 菜单
      .use(diagram.filter(_plugin => {
          // 过滤掉可能引起冲突的视图插件（如果有的话）
          // 通常 diagram 插件包包含 schema, commands, inputRules 等，但不包含视图
          // 这里我们确保没有多余的 view 被注册
          // 实际上 diagram 插件是一个数组，我们保留所有内容，但在注册 diagramView 时要小心
          return true;
      })) 
      // 重要：diagramView 必须在 diagram 之后注册
      .use(diagramView) 
      .config((ctx) => {
         // 配置 Prism 代码高亮
         // @ts-ignore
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
      setLoading(false);

      // 启动 MutationObserver 监听工具栏出现，并注入中文提示
      const injectTooltips = () => {
        const toolbar = document.querySelector('.milkdown-toolbar');
        if (!toolbar) return;

        const items = toolbar.querySelectorAll('.toolbar-item');
        items.forEach((item) => {
          if (item.hasAttribute('data-title')) return;

          // 获取内部 HTML 字符串进行模糊匹配，比单纯匹配 path 更稳健
          const html = item.innerHTML;
          
          if (html.includes('M8.85')) item.setAttribute('data-title', '粗体');
          else if (html.includes('M6.29')) item.setAttribute('data-title', '斜体');
          else if (html.includes('M3.25')) item.setAttribute('data-title', '删除线');
          else if (html.includes('M9.4')) item.setAttribute('data-title', '行内代码');
          else if (html.includes('M17.03')) item.setAttribute('data-title', '链接');
          else if (html.includes('M7 19')) item.setAttribute('data-title', '数学公式');
        });
      };

      // 立即执行一次
      injectTooltips();

      const observer = new MutationObserver(() => {
        injectTooltips();
      });

      // 监听整个 body 的变化，确保能捕捉到 toolbar 的插入和属性变化
      observer.observe(document.body, { 
        childList: true, 
        subtree: true,
        attributes: true,
        // 限制监听的属性，避免性能问题，但要包含可能影响 toolbar 显示的属性
        attributeFilter: ['style', 'class', 'data-show'] 
      });
      
      // 将 observer 绑定到 cleanup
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

  return (
    <div className="editor-container">
      {loading && (
        <div className="loading-state">
          正在初始化编辑器资源...
        </div>
      )}
      <div ref={editorRef} style={{ display: loading ? 'none' : 'block' }} />
    </div>
  );
};

export { MilkdownEditor as Editor };
