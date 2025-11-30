import React, { useEffect, useRef, useState } from 'react';
import { Crepe } from '@milkdown/crepe';
import { listener, listenerCtx } from '@milkdown/plugin-listener';
import { prism, prismConfig } from '@milkdown/plugin-prism';
import { $inputRule } from '@milkdown/utils';
import { InputRule } from '@milkdown/prose/inputrules';
// 移除 insertDiagramCommand 的引入，改用自己重写的 diagram 插件
import { diagram, insertDiagramCommand } from '@milkdown/plugin-diagram';
import { diagramView } from './DiagramView';
import { commandsCtx, schemaCtx, editorViewCtx } from '@milkdown/core';
import { 
  clearTextInCurrentBlockCommand, 
  wrapInBulletListCommand, 
  wrapInOrderedListCommand 
} from '@milkdown/preset-commonmark';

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
            // 1. 重构列表组，去除默认的任务列表
            const listGroup = builder.getGroup('list');
            if (listGroup) {
              listGroup.clear(); // 清空默认列表项

              // 重新添加无序列表
              listGroup.addItem('bulletList', {
                label: '无序列表',
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>',
                onRun: (ctx) => {
                  const commands = ctx.get(commandsCtx);
                  commands.call(wrapInBulletListCommand.key);
                }
              });

              // 重新添加有序列表
              listGroup.addItem('orderedList', {
                label: '有序列表',
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="10" y1="6" x2="21" y2="6"></line><line x1="10" y1="12" x2="21" y2="12"></line><line x1="10" y1="18" x2="21" y2="18"></line><path d="M4 6h1v4"></path><path d="M4 10h2"></path><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"></path></svg>',
                onRun: (ctx) => {
                  const commands = ctx.get(commandsCtx);
                  commands.call(wrapInOrderedListCommand.key);
                }
              });

              // 添加自定义任务列表
              listGroup.addItem('taskList', {
                label: '任务列表',
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
                onRun: (ctx) => {
                  const commands = ctx.get(commandsCtx);
                  const schema = ctx.get(schemaCtx);
                  const view = ctx.get(editorViewCtx);

                  // 1. 先清理当前块
                  commands.call(clearTextInCurrentBlockCommand.key);
                  
                  // 2. 命令式创建任务列表节点
                  try {
                    const paragraph = schema.nodes.paragraph.createAndFill();
                    const listItem = schema.nodes.list_item.createAndFill({ checked: false }, paragraph);
                    const bulletList = schema.nodes.bullet_list.createAndFill(null, listItem);
                    
                    if (view && bulletList) {
                        const { state, dispatch } = view;
                        const { tr } = state;
                        dispatch(tr.replaceSelectionWith(bulletList).scrollIntoView());
                        view.focus();
                    }
                  } catch (e) {
                    console.error('Failed to insert task list', e);
                  }
                }
              });
            }

            // 2. 添加 Mermaid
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

  // Slash Menu Navigation - 混合方案：CSS Attribute 驱动样式，事件模拟驱动逻辑
  useEffect(() => {
    let currentActiveIndex = 0;
    let isMenuVisible = false;

    const getVisibleItems = () => {
      const menu = document.querySelector('.milkdown-slash-menu');
      if (!menu || getComputedStyle(menu).display === 'none') return [];
      const allItems = Array.from(menu.querySelectorAll('.menu-groups .menu-group li'));
      return allItems.filter(item => {
          const el = item as HTMLElement;
          return el.offsetParent !== null && el.offsetHeight > 0;
      });
    };

    // 统一更新状态函数
    const updateState = (items: Element[], newIndex: number, shouldScroll = true, isKeyboard = true) => {
        const menu = document.querySelector('.milkdown-slash-menu');

        // 1. 键盘导航时添加标识
        if (isKeyboard) {
            menu?.classList.add('is-keyboard-nav');
        } else {
            menu?.classList.remove('is-keyboard-nav');
        }
        
        items.forEach((item, index) => {
            // 2. 清除自定义高亮
            item.removeAttribute('data-active');
            // 移除我们自己加的 active 类（如果 Crepe 用的话）
            item.classList.remove('active');
            item.removeAttribute('aria-selected');

            // 3. 暴力清除 Crepe 内部可能残留的状态
            // 注意：如果不清理，Crepe 可能会认为"旧元素"依然处于 hover 状态
            if (index !== newIndex) {
                 item.dispatchEvent(new MouseEvent('mouseout', { view: window, bubbles: true, cancelable: true }));
                 item.dispatchEvent(new MouseEvent('mouseleave', { view: window, bubbles: true, cancelable: true }));
            }
        });
        
        // 4. 设置新选中项
        if (items[newIndex]) {
            const newItem = items[newIndex] as HTMLElement;
            newItem.setAttribute('data-active', 'true');
            // 主动加上 active 类，以防 Crepe 依赖它
            newItem.classList.add('active');
            newItem.setAttribute('aria-selected', 'true');
            
            if (shouldScroll) {
                newItem.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            }
            
            // 5. 仅在键盘模式下模拟鼠标进入，强行同步 Crepe 内部状态
            // 这样回车时，Crepe 才知道当前选中的是谁
            if (isKeyboard) {
                const rect = newItem.getBoundingClientRect();
                const clientX = rect.left + rect.width / 2;
                const clientY = rect.top + rect.height / 2;

                // 模拟完整的 Pointer 和 Mouse 事件序列，确保覆盖所有可能的监听方式
                const eventOptions = {
                    view: window,
                    bubbles: true,
                    cancelable: true,
                    clientX,
                    clientY,
                    isPrimary: true
                };

                // Pointer Events (现代浏览器优先)
                newItem.dispatchEvent(new PointerEvent('pointerover', eventOptions));
                newItem.dispatchEvent(new PointerEvent('pointerenter', eventOptions));
                newItem.dispatchEvent(new PointerEvent('pointermove', eventOptions));

                // Mouse Events (兼容性)
                newItem.dispatchEvent(new MouseEvent('mouseover', eventOptions));
                newItem.dispatchEvent(new MouseEvent('mouseenter', eventOptions));
                newItem.dispatchEvent(new MouseEvent('mousemove', eventOptions));
            }
        }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const menu = document.querySelector('.milkdown-slash-menu');
      if (!menu || getComputedStyle(menu).display === 'none') return;

      const items = getVisibleItems();
      if (items.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        currentActiveIndex = (currentActiveIndex + 1) % items.length;
        updateState(items, currentActiveIndex, true, true);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        currentActiveIndex = (currentActiveIndex - 1 + items.length) % items.length;
        updateState(items, currentActiveIndex, true, true);
      } else if (e.key === 'Enter') {
        // 回车时，优先找 data-active，这代表了我们的"真实"选择
        const activeItem = items[currentActiveIndex] || menu.querySelector('li[data-active="true"]');
        
        if (activeItem) {
            e.preventDefault();
            e.stopPropagation();
            const item = activeItem as HTMLElement;
            
            // 再次确保同步
            const rect = item.getBoundingClientRect();
            const clientX = rect.left + rect.width / 2;
            const clientY = rect.top + rect.height / 2;
            const eventOptions = {
                view: window,
                bubbles: true,
                cancelable: true,
                clientX,
                clientY
            };

            // 再次触发 move 以防万一
            item.dispatchEvent(new MouseEvent('mousemove', eventOptions));
            
            // 模拟按下
            item.dispatchEvent(new MouseEvent('mousedown', eventOptions));
            item.dispatchEvent(new MouseEvent('mouseup', eventOptions));
            
            // 最终点击
            item.click();
            
            currentActiveIndex = 0;
        }
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
       // 关键修复：忽略非用户触发的（模拟的）事件，防止循环调用和状态冲突
       if (!e.isTrusted) return;

       const target = e.target as HTMLElement;
       const menu = document.querySelector('.milkdown-slash-menu');
       
       // 只要鼠标在菜单范围内移动，就立即解除键盘模式，恢复鼠标优先
       if (menu && menu.classList.contains('is-keyboard-nav')) {
           // 简单判断：如果 target 在 menu 内，或者就是 menu
           if (menu.contains(target) || target === menu) {
               menu.classList.remove('is-keyboard-nav');
           }
       }

       const li = target.closest('li');
       if (!li) return;
       if (!menu || !menu.contains(li)) return;

       const items = getVisibleItems();
       const index = items.indexOf(li);
       
       if (index !== -1 && index !== currentActiveIndex) {
           currentActiveIndex = index;
           // 鼠标移动时：不滚动，标记为非键盘操作
           updateState(items, currentActiveIndex, false, false);
       }
    };

    // 观察者：负责重置状态
    const observer = new MutationObserver((mutations) => {
        const menu = document.querySelector('.milkdown-slash-menu');
        if (!menu) return;
        
        const currentlyVisible = getComputedStyle(menu).display !== 'none';

        // 菜单刚打开或内容变化时，重置
        let shouldReset = (!isMenuVisible && currentlyVisible);
        
        if (currentlyVisible && !shouldReset) {
             for (const mutation of mutations) {
                if (mutation.type === 'childList') {
                    shouldReset = true;
                    break;
                }
            }
        }

        isMenuVisible = currentlyVisible;

        if (shouldReset) {
            currentActiveIndex = 0;
            // 使用 requestAnimationFrame 确保 DOM 渲染完成后再执行逻辑
            requestAnimationFrame(() => {
                const items = getVisibleItems();
                if (items.length > 0) {
                    // 初始打开默认为键盘选中第一项
                    updateState(items, 0, true, true);
                }
            });
        }
    });

    observer.observe(document.body, {
        childList: true, 
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'display'] 
    });

    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('mousemove', handleMouseMove, true);

    return () => {
        document.removeEventListener('keydown', handleKeyDown, true);
        document.removeEventListener('mousemove', handleMouseMove, true);
        observer.disconnect();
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
