import { $view } from '@milkdown/utils';
import { diagramSchema } from '@milkdown/plugin-diagram';
import type { NodeView, EditorView } from '@milkdown/prose/view';
import type { Node } from '@milkdown/prose/model';
import mermaid from 'mermaid';

mermaid.initialize({ startOnLoad: false, theme: 'neutral' });

const TEMPLATES = {
  '流程图': `graph TD\n    A[开始] --> B{判断}\n    B -- 是 --> C[执行]\n    B -- 否 --> D[结束]\n    C --> D`,
  '时序图': `sequenceDiagram\n    Alice->>John: Hello John, how are you?\n    John-->>Alice: Great!\n    Alice-)John: See you later!`,
  '类图': `classDiagram\n    Animal <|-- Duck\n    Animal <|-- Fish\n    Animal <|-- Zebra\n    class Animal{\n        +int age\n        +String gender\n        +isMammal()\n        +mate()\n    }\n    class Duck{\n        +String beakColor\n        +swim()\n        +quack()\n    }`,
  '状态图': `stateDiagram-v2\n    [*] --> Still\n    Still --> [*]\n    Still --> Moving\n    Moving --> Still\n    Moving --> Crash\n    Crash --> [*]`,
  '甘特图': `gantt\n    title 甘特图示例\n    dateFormat  YYYY-MM-DD\n    section Section\n    A task           :a1, 2014-01-01, 30d\n    Another task     :after a1  , 20d`,
  '饼图': `pie title 饼图示例\n    "Dogs" : 386\n    "Cats" : 85\n    "Rats" : 15`
};

type LayoutMode = 'horizontal' | 'vertical';
type ViewMode = 'preview' | 'split';

class MermaidView implements NodeView {
  dom: HTMLElement;
  node: Node;
  view: EditorView;
  getPos: () => number | undefined;
  
  private code: string;
  private id: string;
  private container: HTMLElement; // Preview container
  private editorContainer: HTMLElement; // Code editor wrapper
  private textarea: HTMLTextAreaElement;
  private layoutBtn: HTMLButtonElement | undefined;
  private debouncedRender: () => void;
  private layout: LayoutMode = 'horizontal';
  private viewMode: ViewMode = 'split';
  private mainWrapper: HTMLElement; // Flex container for code + preview

  constructor(node: Node, view: EditorView, getPos: () => number | undefined) {
    this.node = node;
    this.view = view;
    this.getPos = getPos;
    this.code = (node.attrs && node.attrs.value) || '';
    this.id = 'mermaid_' + Math.random().toString(36).slice(2, 9);

    this.debouncedRender = this.debounce(() => this.renderMermaid(), 500);

    // Root Wrapper
    this.dom = document.createElement('div');
    this.dom.classList.add('mermaid-wrapper');
    this.dom.contentEditable = 'false';

    // 1. Toolbar
    const toolbar = this.createToolbar();
    
    // 2. Main Content Wrapper (Flex)
    this.mainWrapper = document.createElement('div');
    this.mainWrapper.className = 'mermaid-content-wrapper layout-horizontal';

    // 3. Editor Part
    this.editorContainer = document.createElement('div');
    this.editorContainer.classList.add('mermaid-editor-container');
    
    this.textarea = document.createElement('textarea');
    this.textarea.placeholder = '输入 Mermaid 代码...';
    this.textarea.value = this.code;
    this.textarea.spellcheck = false;
    this.textarea.autocomplete = "off";
    this.textarea.autocapitalize = "off";
    // 强制确保可编辑
    this.textarea.style.userSelect = "text";
    this.textarea.style.cursor = "text";
    
    this.textarea.addEventListener('input', (e) => {
        const val = (e.target as HTMLTextAreaElement).value;
        this.updateAttrs(val);
        this.debouncedRender();
    });
    
    // Explicitly handle focus and click
    this.textarea.addEventListener('click', (e) => {
        e.stopPropagation();
        (e.target as HTMLTextAreaElement).focus();
    });
    
    this.textarea.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        // Do NOT prevent default to allow selection
        (e.target as HTMLTextAreaElement).focus();
    });

    // Stop propagation to prevent ProseMirror from interfering
    this.textarea.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Tab') {
            e.preventDefault();
            const target = e.target as HTMLTextAreaElement;
            const start = target.selectionStart;
            const end = target.selectionEnd;
            
            // Insert 2 spaces
            const value = target.value;
            target.value = value.substring(0, start) + '  ' + value.substring(end);
            
            // Move cursor
            target.selectionStart = target.selectionEnd = start + 2;
            
            // Trigger update
            this.updateAttrs(target.value);
            this.debouncedRender();
        }
    });
    this.textarea.addEventListener('keypress', (e) => e.stopPropagation());
    this.textarea.addEventListener('keyup', (e) => e.stopPropagation());
    this.textarea.addEventListener('mouseup', (e) => e.stopPropagation());
    this.textarea.addEventListener('focus', (e) => e.stopPropagation());
    this.textarea.addEventListener('blur', (e) => e.stopPropagation());
    this.textarea.addEventListener('paste', (e) => e.stopPropagation());
    this.textarea.addEventListener('copy', (e) => e.stopPropagation());
    this.textarea.addEventListener('cut', (e) => e.stopPropagation());

    this.editorContainer.appendChild(this.textarea);

    // 4. Preview Part
    this.container = document.createElement('div');
    this.container.classList.add('mermaid-preview');
    this.container.title = "双击进入编辑模式";
    
    // Double click to switch to split view (edit mode)
    this.container.ondblclick = () => {
        if (this.viewMode === 'preview') {
            this.viewMode = 'split';
            const viewModeBtn = this.dom.querySelector('.mermaid-actions button:nth-child(2)') as HTMLButtonElement;
            if (viewModeBtn) this.updateViewModeBtnIcon(viewModeBtn);
            this.updateLayout();
        }
    };

    // Assemble
    this.mainWrapper.appendChild(this.editorContainer);
    this.mainWrapper.appendChild(this.container);

    this.dom.appendChild(toolbar);
    this.dom.appendChild(this.mainWrapper);

    // Initialize state
    this.updateLayout();
    // Default is now Split view, horizontal layout, no explicit "setEditing" call needed for state
    // The toolbar will be handled via CSS to be always visible

    // Initial Render
    requestAnimationFrame(() => {
        this.renderMermaid();
    });
  }

  createToolbar() {
    const toolbar = document.createElement('div');
    toolbar.className = 'mermaid-toolbar';

    // Left: Templates
    const templateSelect = document.createElement('select');
    templateSelect.className = 'mermaid-template-select';
    const defaultOption = document.createElement('option');
    defaultOption.text = '选择模板...';
    defaultOption.value = '';
    templateSelect.appendChild(defaultOption);
    
    Object.entries(TEMPLATES).forEach(([name, tpl]) => {
        const opt = document.createElement('option');
        opt.text = name;
        opt.value = tpl;
        templateSelect.appendChild(opt);
    });

    templateSelect.onchange = (e) => {
        const val = (e.target as HTMLSelectElement).value;
        if (val) {
            this.textarea.value = val;
            this.updateAttrs(val);
            this.renderMermaid();
            (e.target as HTMLSelectElement).value = ''; // Reset
        }
    };
    toolbar.appendChild(templateSelect);

    // Right: Actions
    const actions = document.createElement('div');
    actions.className = 'mermaid-actions';

    // 1. Layout Button (Switch Layout)
    const layoutBtn = document.createElement('button');
    layoutBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.layout = this.layout === 'horizontal' ? 'vertical' : 'horizontal';
        this.updateLayoutBtnIcon(layoutBtn);
        this.updateLayout();
    };
    this.layoutBtn = layoutBtn;
    this.updateLayoutBtnIcon(layoutBtn);
    actions.appendChild(layoutBtn);

    // 2. Code/Preview Toggle Button
    const viewModeBtn = document.createElement('button');
    viewModeBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.viewMode = this.viewMode === 'split' ? 'preview' : 'split';
        this.updateViewModeBtnIcon(viewModeBtn);
        this.updateLayout(); // Updates visibility of layout btn
    };
    this.updateViewModeBtnIcon(viewModeBtn);
    actions.appendChild(viewModeBtn);

    // Edit/Done button removed as requested

    toolbar.appendChild(actions);
    return toolbar;
  }

  updateLayoutBtnIcon(btn: HTMLButtonElement) {
      // If current is horizontal, button should suggest switching to vertical (Rows)
      if (this.layout === 'horizontal') {
          // Vertical Layout Icon (Stack)
          btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="6" rx="1" /><rect x="4" y="14" width="16" height="6" rx="1" /></svg>';
          btn.title = "切换为上下布局";
      } else {
          // Horizontal Layout Icon (Side-by-side)
          btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6" height="16" rx="1" /><rect x="14" y="4" width="6" height="16" rx="1" /></svg>';
          btn.title = "切换为左右布局";
      }
  }

  updateViewModeBtnIcon(btn: HTMLButtonElement) {
      if (this.viewMode === 'split') {
          // Currently Split (Showing Code). Action: Hide Code / View Preview.
          // Icon: Eye
          btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
          btn.title = "隐藏源码 (仅预览)";
      } else {
          // Currently Preview. Action: Show Code.
          // Icon: Code
          btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>';
          btn.title = "显示源码";
      }
  }

  updateLayout() {
      // Reset classes
      this.mainWrapper.className = `mermaid-content-wrapper layout-${this.layout} mode-${this.viewMode}`;
      
      // Handle visibility based on viewMode
      // In 'preview' mode, we hide the editor.
      // In 'split' mode, we show both editor and preview.
      this.editorContainer.style.display = this.viewMode === 'preview' ? 'none' : 'flex';
      // Preview is always visible in both modes
      this.container.style.display = 'flex';

      // Handle flex direction based on layout (only relevant for split mode)
      if (this.viewMode === 'split') {
          this.mainWrapper.style.flexDirection = this.layout === 'horizontal' ? 'row' : 'column';
          if (this.layoutBtn) this.layoutBtn.style.display = 'flex';
      } else {
          // In preview mode, direction doesn't matter as only one child is visible, 
          // but we hide layout button as it's irrelevant
          this.mainWrapper.style.flexDirection = 'column';
          if (this.layoutBtn) this.layoutBtn.style.display = 'none';
      }
  }

  debounce(func: Function, wait: number) {
    let timeout: any;
    return (...args: any[]) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func.apply(this, args), wait);
    };
  }

  updateAttrs(code: string) {
      this.code = code;
      if (typeof this.getPos === 'function') {
          const pos = this.getPos();
          if (pos !== undefined) {
              try {
                  const tr = this.view.state.tr.setNodeMarkup(pos, undefined, {
                      ...this.node.attrs,
                      value: code
                  });
                  this.view.dispatch(tr);
              } catch (e) {
                  // Ignore errors
              }
          }
      }
  }

  async renderMermaid() {
      const codeToRender = this.code.trim() || 'graph TD;\nA[空图表] --> B[点击右上角编辑];';
      try {
          try {
              await mermaid.parse(codeToRender);
          } catch (e) {
              throw e;
          }

          const renderId = this.id + '_r' + Date.now();
          const { svg } = await mermaid.render(renderId, codeToRender);
          this.container.innerHTML = svg;
      } catch (error) {
          let message = "语法错误";
          if (error instanceof Error) {
              message = error.message;
              if (message.length > 100) message = message.substring(0, 100) + "...";
          } else if (typeof error === 'string') {
              message = error;
          } else if ((error as any).str) {
              message = (error as any).str;
          }
          
          this.container.innerHTML = `<div class="mermaid-error">
            <div style="font-weight:bold;margin-bottom:4px;">渲染错误</div>
            <div style="font-size:12px;opacity:0.8;">${message}</div>
          </div>`;
      }
  }

  update(node: Node) {
      if (node.type !== this.node.type) return false;
      this.node = node;
      const newCode = (node.attrs && node.attrs.value) || '';
      
      if (newCode !== this.code) {
          this.code = newCode;
          if (this.textarea.value !== newCode) {
              this.textarea.value = newCode;
              this.renderMermaid();
          }
      }
      return true;
  }
  
  ignoreMutation() {
      return true;
  }

  stopEvent(event: Event) {
      // Allow interactions within the toolbar and editor container
      return this.editorContainer.contains(event.target as any) || this.dom.querySelector('.mermaid-toolbar')?.contains(event.target as any) || false;
  }
}

// @ts-ignore
export const diagramView = $view(diagramSchema.node, (ctx) => (node, view, getPos) => {
    return new MermaidView(node, view, getPos);
});
