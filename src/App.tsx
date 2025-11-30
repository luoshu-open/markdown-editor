import { useRef, useState } from 'react';
import { MarkdownEditor, MarkdownEditorRef } from './components';
import { MarkdownInputDialog } from './components/MarkdownInputDialog';

function App() {
  const editorRef = useRef<MarkdownEditorRef>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentMarkdown, setCurrentMarkdown] = useState('');

  const handleGetMarkdown = () => {
    if (editorRef.current) {
      const markdown = editorRef.current.getMarkdown();
      if (markdown) {
        setCurrentMarkdown(markdown);
        navigator.clipboard.writeText(markdown).then(() => {
          alert('Markdown内容已复制到剪贴板！');
        }).catch(() => {
          alert('获取Markdown成功，请查看控制台输出');
          console.log('Markdown content:', markdown);
        });
      }
    }
  };

  const handleSetMarkdown = () => {
    if (editorRef.current) {
      const markdown = editorRef.current.getMarkdown() || '';
      setCurrentMarkdown(markdown);
      setIsDialogOpen(true);
    }
  };

  const handleDialogConfirm = (markdown: string) => {
    if (editorRef.current) {
      editorRef.current.setMarkdown(markdown);
    }
  };

  return (
    <>
      <header className="app-header">
        <div className="header-title">Markdown 文档</div>
        <div className="header-actions">
          <button className="btn" onClick={handleGetMarkdown}>获取 Markdown</button>
          <button className="btn" onClick={handleSetMarkdown}>设置 Markdown</button>
          <button className="btn" onClick={() => window.print()}>导出 PDF</button>
          <button className="btn btn-primary">分享</button>
        </div>
      </header>
      <main className="editor-scroller">
        <div className="editor-container">
          <MarkdownEditor
            ref={editorRef}
            height="100%"
            style={{
              minHeight: 'calc(100vh - 100px)',
            }}
          />
        </div>
      </main>

      {/* Markdown 输入对话框 */}
      <MarkdownInputDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onConfirm={handleDialogConfirm}
        initialMarkdown={currentMarkdown}
      />
    </>
  );
}

export default App;
