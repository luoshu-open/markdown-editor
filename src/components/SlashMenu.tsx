import React, { useEffect, useState, useRef, useCallback } from 'react';
import { EditorView } from '@milkdown/prose/view';
import { Ctx } from '@milkdown/ctx';
import { 
  wrapInBulletListCommand, 
  wrapInOrderedListCommand,
  wrapInHeadingCommand,
  wrapInBlockquoteCommand,
  insertHrCommand,
  createCodeBlockCommand,
  insertImageCommand,
} from '@milkdown/preset-commonmark';
import { insertTableCommand } from '@milkdown/preset-gfm';
import { insertDiagramCommand } from '@milkdown/plugin-diagram';
import { commandsCtx, schemaCtx, editorViewCtx } from '@milkdown/core';
import { clearTextInCurrentBlockCommand } from '@milkdown/preset-commonmark';

export interface SlashMenuItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  command: (ctx: Ctx) => void;
}

interface SlashMenuProps {
  view: EditorView | null;
  ctx: Ctx | null;
  opened: boolean;
  filter?: string;
  position: { top: number; left: number } | null;
  onClose: () => void;
}

const ICONS = {
  h1: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="M17 12l3-2v8"/></svg>,
  h2: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="M21 18h-4c0-4 4-3 4-6 0-1.5-2-2.5-4-1"/></svg>,
  h3: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="M17.5 10.5c1.7-1 3.5 0 3.5 1.5a2 2 0 0 1-2 2"/><path d="M17 17.5c2 1.5 4 .3 4-1.5a2 2 0 0 0-2-2"/></svg>,
  bullet: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>,
  ordered: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="10" y1="6" x2="21" y2="6"></line><line x1="10" y1="12" x2="21" y2="12"></line><line x1="10" y1="18" x2="21" y2="18"></line><path d="M4 6h1v4"></path><path d="M4 10h2"></path><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"></path></svg>,
  task: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>,
  quote: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/></svg>,
  code: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>,
  divider: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line></svg>,
  image: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>,
  table: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18"/></svg>,
  mermaid: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="M18.7 8l-5.1 5.2-2.8-2.7L7 14.3"/></svg>,
};

const MENU_ITEMS: SlashMenuItem[] = [
  {
    id: 'h1',
    label: '一级标题',
    icon: ICONS.h1,
    command: (ctx) => ctx.get(commandsCtx).call(wrapInHeadingCommand.key, 1),
  },
  {
    id: 'h2',
    label: '二级标题',
    icon: ICONS.h2,
    command: (ctx) => ctx.get(commandsCtx).call(wrapInHeadingCommand.key, 2),
  },
  {
    id: 'h3',
    label: '三级标题',
    icon: ICONS.h3,
    command: (ctx) => ctx.get(commandsCtx).call(wrapInHeadingCommand.key, 3),
  },
  {
    id: 'bulletList',
    label: '无序列表',
    icon: ICONS.bullet,
    command: (ctx) => ctx.get(commandsCtx).call(wrapInBulletListCommand.key),
  },
  {
    id: 'orderedList',
    label: '有序列表',
    icon: ICONS.ordered,
    command: (ctx) => ctx.get(commandsCtx).call(wrapInOrderedListCommand.key),
  },
  {
    id: 'taskList',
    label: '任务列表',
    icon: ICONS.task,
    command: (ctx) => {
      const commands = ctx.get(commandsCtx);
      const schema = ctx.get(schemaCtx);
      const view = ctx.get(editorViewCtx);

      // 1. 先清理当前块 (去除 /)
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
  },
  {
    id: 'quote',
    label: '引用',
    icon: ICONS.quote,
    command: (ctx) => ctx.get(commandsCtx).call(wrapInBlockquoteCommand.key),
  },
  {
    id: 'divider',
    label: '分割线',
    icon: ICONS.divider,
    command: (ctx) => ctx.get(commandsCtx).call(insertHrCommand.key),
  },
  {
    id: 'code',
    label: '代码块',
    icon: ICONS.code,
    command: (ctx) => ctx.get(commandsCtx).call(createCodeBlockCommand.key),
  },
  {
    id: 'image',
    label: '图片',
    icon: ICONS.image,
    command: (ctx) => ctx.get(commandsCtx).call(insertImageCommand.key),
  },
  {
    id: 'table',
    label: '表格',
    icon: ICONS.table,
    command: (ctx) => ctx.get(commandsCtx).call(insertTableCommand.key),
  },
  {
    id: 'mermaid',
    label: 'Mermaid 图表',
    icon: ICONS.mermaid,
    command: (ctx) => {
      const commands = ctx.get(commandsCtx);
      commands.call(clearTextInCurrentBlockCommand.key);
      commands.call(insertDiagramCommand.key);
    }
  }
];

export const SlashMenu: React.FC<SlashMenuProps> = ({ view, ctx, opened, filter = '', position, onClose }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const activeItemRef = useRef<HTMLLIElement | null>(null);
  // 跟踪操作模式：'keyboard' | 'mouse' | null
  const operationModeRef = useRef<'keyboard' | 'mouse' | null>(null);
  // 存储最新的 filter 值，避免闭包问题
  const filterRef = useRef(filter);
  const filteredItemsRef = useRef<typeof filteredItems>([]);

  const filteredItems = React.useMemo(() => {
    if (!filter) return MENU_ITEMS;
    const lowerFilter = filter.toLowerCase();
    return MENU_ITEMS.filter(item =>
      item.label.toLowerCase().includes(lowerFilter) ||
      item.id.toLowerCase().includes(lowerFilter)
    );
  }, [filter]);

  // 更新 ref 值
  useEffect(() => {
    filterRef.current = filter;
    filteredItemsRef.current = filteredItems;
  }, [filter, filteredItems]);

  // 当菜单打开或筛选改变时，重置选中项
  useEffect(() => {
    if (opened) {
      setActiveIndex(0);
      operationModeRef.current = null; // 重置操作模式
    }
  }, [opened, filter]);

  // 当选中项改变时，滚动到可见区域（仅键盘操作时）
  useEffect(() => {
    if (activeItemRef.current && opened && operationModeRef.current === 'keyboard') {
      // 使用 requestAnimationFrame 确保 DOM 更新后再滚动
      requestAnimationFrame(() => {
        if (activeItemRef.current) {
          activeItemRef.current.scrollIntoView({
            block: 'nearest',
            behavior: 'smooth'
          });
        }
      });
    }
  }, [activeIndex, opened]);

  const executeCommand = useCallback((item: SlashMenuItem) => {
    if (!ctx) return;

    if (view) {
      const { state, dispatch } = view;
      const { from } = state.selection;
      // 使用 ref 中的最新 filter 值，避免闭包问题
      const currentFilter = filterRef.current;
      const deleteLength = 1 + currentFilter.length;

      const tr = state.tr.delete(from - deleteLength, from);
      dispatch(tr);
    }

    item.command(ctx);
    onClose();
  }, [ctx, view, onClose]);

  useEffect(() => {
    if (!opened) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const currentFilteredItems = filteredItemsRef.current;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopImmediatePropagation();
        operationModeRef.current = 'keyboard'; // 标记为键盘操作
        setActiveIndex(prev => (prev + 1) % currentFilteredItems.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopImmediatePropagation();
        operationModeRef.current = 'keyboard'; // 标记为键盘操作
        setActiveIndex(prev => (prev - 1 + currentFilteredItems.length) % currentFilteredItems.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopImmediatePropagation();

        // 使用最新的 activeIndex 状态和 filteredItems
        setActiveIndex(currentIndex => {
          if (currentFilteredItems.length > 0 && currentIndex >= 0 && currentIndex < currentFilteredItems.length) {
            const itemToExecute = currentFilteredItems[currentIndex];
            if (itemToExecute) {
              // 使用 setTimeout 确保 state 更新后再执行命令
              setTimeout(() => {
                executeCommand(itemToExecute);
              }, 0);
            }
          } else {
            onClose();
          }
          return currentIndex; // 保持当前索引不变
        });
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('mousedown', handleClickOutside, true);

    // 监听鼠标移动，当鼠标明确移动到菜单项上时，切换到鼠标模式
    // 这样可以避免滚动时鼠标位置变化导致的误触发
    const handleMouseMove = (e: MouseEvent) => {
      // 当鼠标在菜单内移动时，如果用户明确将鼠标移动到某个菜单项上
      // 则切换到鼠标模式（这个逻辑在 onMouseEnter 中处理）
      // 这里主要用于检测鼠标是否离开菜单区域
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        // 鼠标离开菜单区域，保持当前模式不变
        // 如果之前是键盘模式，继续键盘模式
        // 如果之前是鼠标模式，也保持不变
      }
    };
    window.addEventListener('mousemove', handleMouseMove, true);

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('mousedown', handleClickOutside, true);
      window.removeEventListener('mousemove', handleMouseMove, true);
    };
  }, [opened, executeCommand, onClose, filteredItems]);

  // 计算菜单位置，确保在视口内可见
  const adjustedPosition = React.useMemo(() => {
    if (!position) return null;
    
    const menuHeight = 320; // maxHeight
    const menuWidth = 240;
    const padding = 10; // 距离视口边缘的最小距离
    
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;
    
    let top = position.top;
    let left = position.left;
    
    // 检查下方空间是否足够
    if (position.top + menuHeight + padding > viewportHeight) {
      // 如果下方空间不足，尝试显示在上方
      const spaceAbove = position.top;
      if (spaceAbove > menuHeight + padding) {
        // 上方空间足够，显示在上方
        top = position.top - menuHeight - 5;
      } else {
        // 上下空间都不足，调整到视口内
        top = Math.max(padding, viewportHeight - menuHeight - padding);
      }
    }
    
    // 检查右侧空间是否足够
    if (position.left + menuWidth + padding > viewportWidth) {
      // 如果右侧空间不足，调整到左侧
      left = Math.max(padding, viewportWidth - menuWidth - padding);
    }
    
    // 确保不超出左边界
    if (left < padding) {
      left = padding;
    }
    
    return { top, left };
  }, [position]);

  if (!opened || !adjustedPosition || filteredItems.length === 0) return null;

  return (
    <div 
      ref={menuRef}
      className="custom-slash-menu"
      style={{
        position: 'fixed',
        top: adjustedPosition.top,
        left: adjustedPosition.left,
        zIndex: 9999,
        backgroundColor: 'white',
        border: '1px solid #eee',
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
        width: '240px',
        maxHeight: '320px',
        overflowY: 'auto',
        padding: '6px',
      }}
    >
      <div className="menu-header" style={{ padding: '4px 8px', fontSize: '12px', color: '#888', borderBottom: '1px solid #f5f5f5', marginBottom: '4px' }}>
        基础块
      </div>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {filteredItems.map((item, index) => (
          <li
            key={item.id}
            ref={index === activeIndex ? activeItemRef : null}
            className={`menu-item ${index === activeIndex ? 'active' : ''}`}
            onClick={() => {
              operationModeRef.current = 'mouse';
              executeCommand(item);
            }}
            onMouseEnter={(e) => {
              // 键盘模式下，完全忽略鼠标悬停事件
              // 只有在非键盘模式下才允许鼠标更新选中项
              if (operationModeRef.current !== 'keyboard') {
                operationModeRef.current = 'mouse';
                setActiveIndex(index);
              }
            }}
            style={{
              padding: '8px 12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              borderRadius: '4px',
              backgroundColor: index === activeIndex ? '#f3f4f6' : 'transparent',
              color: index === activeIndex ? '#111' : '#444',
              transition: 'background-color 0.1s',
            }}
          >
            <span style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#666' }}>
              {item.icon}
            </span>
            <span style={{ fontSize: '14px' }}>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
