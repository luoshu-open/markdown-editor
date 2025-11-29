import { MilkdownProvider } from '@milkdown/react';
import { Editor } from './components/Editor';

function App() {
  return (
    <>
      <header className="app-header">
        <div className="header-title">Markdown 文档</div>
        <div className="header-actions">
          <button className="btn" onClick={() => window.print()}>导出 PDF</button>
          <button className="btn btn-primary">分享</button>
        </div>
      </header>
      <main className="editor-scroller">
        <MilkdownProvider>
          <Editor />
        </MilkdownProvider>
      </main>
    </>
  );
}

export default App;
