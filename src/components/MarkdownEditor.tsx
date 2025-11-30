import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef, useCallback } from 'react';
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

// 组件配置接口
export interface MarkdownEditorConfig {
  /** 初始内容 */
  initialContent?: string;
  /** 是否为只读模式 */
  readonly?: boolean;
  /** 占位符文本 */
  placeholder?: string;
  /** 是否显示加载状态 */
  showLoading?: boolean;
  /** 自定义样式类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 功能开关配置 */
  features?: {
    /** 是否启用代码高亮 */
    codeHighlight?: boolean;
    /** 是否启用图表支持 */
    diagram?: boolean;
    /** 是否启用斜杠菜单 */
    slashMenu?: boolean;
  };
}

// 事件回调接口
export interface MarkdownEditorEvents {
  /** 内容变化时的回调 */
  onChange?: (markdown: string) => void;
  /** 编辑器创建完成时的回调 */
  onReady?: (editor: MarkdownEditorRef) => void;
  /** 编辑器销毁时的回调 */
  onDestroy?: () => void;
  /** 获得焦点时的回调 */
  onFocus?: () => void;
  /** 失去焦点时的回调 */
  onBlur?: () => void;
}

// 组件Props接口
export interface MarkdownEditorProps extends MarkdownEditorConfig, MarkdownEditorEvents {
  /** 编辑器高度 */
  height?: string | number;
  /** 编辑器宽度 */
  width?: string | number;
}

// 组件暴露的API接口
export interface MarkdownEditorRef {
  /** 获取Markdown内容 */
  getMarkdown: () => string | undefined;
  /** 设置Markdown内容 */
  setMarkdown: (markdown: string) => void;
  /** 清空编辑器内容 */
  clear: () => void;
  /** 插入内容到当前光标位置 */
  insertText: (text: string) => void;
  /** 获取选中的文本 */
  getSelectedText: () => string;
  /** 设置是否只读 */
  setReadonly: (readonly: boolean) => void;
  /** 获取是否只读 */
  getReadonly: () => boolean;
  /** 聚焦编辑器 */
  focus: () => void;
  /** 失去焦点 */
  blur: () => void;
  /** 销毁编辑器 */
  destroy: () => void;
  /** 获取底层的Crepe实例 */
  getCrepeInstance: () => Crepe | null;
}

export const MarkdownEditor = forwardRef<MarkdownEditorRef, MarkdownEditorProps>((props, ref) => {
  const {
    initialContent = '',
    readonly = false,
    placeholder = '输入 / 唤起命令，或输入内容...',
    showLoading = true,
    className = '',
    style = {},
    height = 'auto',
    width = '100%',
    features = {
      codeHighlight: true,
      diagram: true,
      slashMenu: true,
    },
    onChange,
    onReady,
    onDestroy,
    onFocus,
    onBlur,
  } = props;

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

  // 获取Markdown内容
  const getMarkdown = useCallback(() => {
    if (crepeRef.current) {
      return crepeRef.current.getMarkdown();
    }
    return undefined;
  }, []);

  // 设置Markdown内容
  const setMarkdown = useCallback((markdown: string) => {
    if (crepeRef.current) {
      try {
        crepeRef.current.editor.action((ctx) => {
          const view = ctx.get(editorViewCtx);
          const schema = ctx.get(schemaCtx);

          if (view && schema) {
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
      }
    }
  }, []);

  // 清空内容
  const clear = useCallback(() => {
    setMarkdown('');
  }, [setMarkdown]);

  // 插入文本到当前光标位置
  const insertText = useCallback((text: string) => {
    if (crepeRef.current) {
      crepeRef.current.editor.action((ctx) => {
        const view = ctx.get(editorViewCtx);
        if (view) {
          const { state, dispatch } = view;
          const { from, to } = state.selection;
          const tr = state.tr.insertText(text, from, to);
          dispatch(tr);
        }
      });
    }
  }, []);

  // 获取选中的文本
  const getSelectedText = useCallback(() => {
    if (crepeRef.current) {
      return crepeRef.current.editor.action((ctx) => {
        const view = ctx.get(editorViewCtx);
        if (view) {
          const { state } = view;
          const { from, to } = state.selection;
          return state.doc.textBetween(from, to);
        }
        return '';
      });
    }
    return '';
  }, []);

  // 设置只读模式
  const setReadonly = useCallback((isReadonly: boolean) => {
    if (crepeRef.current) {
      crepeRef.current.setReadonly(isReadonly);
    }
  }, []);

  // 获取只读状态
  const getReadonly = useCallback(() => {
    if (crepeRef.current) {
      return crepeRef.current.readonly;
    }
    return false;
  }, []);

  // 聚焦编辑器
  const focus = useCallback(() => {
    if (crepeRef.current) {
      crepeRef.current.editor.action((ctx) => {
        const view = ctx.get(editorViewCtx);
        if (view) {
          view.focus();
        }
      });
    }
  }, []);

  // 失去焦点
  const blur = useCallback(() => {
    if (crepeRef.current) {
      crepeRef.current.editor.action((ctx) => {
        const view = ctx.get(editorViewCtx);
        if (view) {
          // 使用 DOM API 来失去焦点
          view.dom.blur();
        }
      });
    }
  }, []);

  // 销毁编辑器
  const destroy = useCallback(() => {
    if (crepeRef.current) {
      crepeRef.current.destroy();
      crepeRef.current = null;
    }
  }, []);

  // 获取Crepe实例
  const getCrepeInstance = useCallback(() => {
    return crepeRef.current;
  }, []);

  // 暴露API给父组件
  useImperativeHandle(ref, () => ({
    getMarkdown,
    setMarkdown,
    clear,
    insertText,
    getSelectedText,
    setReadonly,
    getReadonly,
    focus,
    blur,
    destroy,
    getCrepeInstance,
  }), [
    getMarkdown,
    setMarkdown,
    clear,
    insertText,
    getSelectedText,
    setReadonly,
    getReadonly,
    focus,
    blur,
    destroy,
    getCrepeInstance,
  ]);

  useEffect(() => {
    if (!editorRef.current || crepeRef.current) return;

    const crepe = new Crepe({
      root: editorRef.current,
      defaultValue: initialContent,
      features: {
        [Crepe.Feature.CodeMirror]: false,
        [Crepe.Feature.Latex]: false,
      },
      featureConfigs: {
        [Crepe.Feature.BlockEdit]: {
          buildMenu: () => {}
        },
        [Crepe.Feature.Placeholder]: {
          text: placeholder,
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

          const parent = $from.parent;
          const textBefore = parent.textBetween(0, $from.parentOffset, null, '\ufffc');

          const match = textBefore.match(/(?:^|\s)\/([^/\s]*)$/);

          if (match) {
            const matchText = match[0];
            const query = match[1];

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
        // 设置事件监听
        ctx.get(listenerCtx).markdownUpdated((_ctx, markdown) => {
          if (onChange) {
            onChange(markdown);
          }
        });

        // 使用自定义插件来监听焦点事件
        const focusPlugin = new Plugin({
          key: new PluginKey('focus-listener'),
          props: {
            handleDOMEvents: {
              focus: () => {
                onFocus?.();
                return false;
              },
              blur: () => {
                onBlur?.();
                return false;
              },
            },
          },
        });

        // 注册插件
        ctx.update(prosePluginsCtx, (prev) => [...prev, customSlashPlugin, focusPlugin]);
      })
      .use(listener)
      .use(slashInputRule);

    // 添加功能插件
    if (features.codeHighlight) {
      crepe.editor
        .use(prism)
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
    }

    if (features.diagram) {
      crepe.editor
        .use(diagram.filter(_plugin => true))
        .use(diagramView);
    }

    crepe.create().then(() => {
      crepeRef.current = crepe;
      setCtx(crepe.editor.ctx);
      setLoading(false);

      // 设置只读状态
      if (readonly) {
        crepe.setReadonly(readonly);
      }

      // 触发就绪回调
      onReady?.({
        getMarkdown,
        setMarkdown,
        clear,
        insertText,
        getSelectedText,
        setReadonly,
        getReadonly,
        focus,
        blur,
        destroy,
        getCrepeInstance,
      });
    });

    return () => {
      if (crepeRef.current) {
        crepeRef.current.destroy();
        crepeRef.current = null;
        onDestroy?.();
      }
    };
  }, []);

  // 处理props变化
  useEffect(() => {
    if (crepeRef.current) {
      crepeRef.current.setReadonly(readonly);
    }
  }, [readonly]);

  const containerStyle: React.CSSProperties = {
    ...style,
    height: typeof height === 'number' ? `${height}px` : height,
    width: typeof width === 'number' ? `${width}px` : width,
  };

  return (
    <div className={`markdown-editor ${className}`} style={containerStyle}>
      {/* Hide the default Milkdown/Crepe slash menu */}
      <style>{`.milkdown-slash-menu { display: none !important; }`}</style>

      {showLoading && loading && (
        <div className="editor-loading" style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '200px',
          color: '#999',
          fontSize: '14px',
        }}>
          正在初始化编辑器资源...
        </div>
      )}

      <div
        ref={editorRef}
        style={{
          display: loading ? 'none' : 'block',
          height: loading ? 0 : '100%'
        }}
      />

      {features.slashMenu && (
        <SlashMenu
          view={ctx?.get(editorViewCtx)}
          ctx={ctx}
          opened={slashMenuState.opened}
          position={slashMenuState.position}
          filter={slashMenuState.filter}
          onClose={() => setSlashMenuState(prev => ({ ...prev, opened: false }))}
        />
      )}
    </div>
  );
});

MarkdownEditor.displayName = 'MarkdownEditor';