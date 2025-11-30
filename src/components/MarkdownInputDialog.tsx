import React, { useState, useRef, useEffect } from 'react';

interface MarkdownInputDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (markdown: string) => void;
  initialMarkdown?: string;
}

export const MarkdownInputDialog: React.FC<MarkdownInputDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  initialMarkdown = ''
}) => {
  const [markdown, setMarkdown] = useState(initialMarkdown);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setMarkdown(initialMarkdown);
  }, [initialMarkdown]);

  useEffect(() => {
    if (isOpen && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  }, [isOpen]);

  const handleConfirm = () => {
    onConfirm(markdown);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleConfirm();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: 'white',
          borderRadius: '8px',
          padding: '24px',
          width: '90%',
          maxWidth: '600px',
          maxHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{
          margin: '0 0 16px 0',
          color: '#1f2329',
          fontSize: '18px',
          fontWeight: '600'
        }}>
          设置 Markdown 内容
        </h3>

        <textarea
          ref={textareaRef}
          value={markdown}
          onChange={(e) => setMarkdown(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="请输入 Markdown 内容..."
          style={{
            flex: 1,
            minHeight: '300px',
            padding: '12px',
            border: '1px solid #dee0e3',
            borderRadius: '6px',
            fontSize: '14px',
            fontFamily: "'Monaco', 'Menlo', 'Ubuntu Mono', monospace",
            lineHeight: '1.6',
            resize: 'none',
            outline: 'none',
          }}
          autoFocus
        />

        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '16px',
          fontSize: '12px',
          color: '#8f959e',
        }}>
          <div>提示: Ctrl+Enter 快速确认，Esc 取消</div>
          <div>{markdown.length} 字符</div>
        </div>

        <div style={{
          display: 'flex',
          gap: '8px',
          justifyContent: 'flex-end',
          marginTop: '16px',
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '8px 16px',
              border: '1px solid #dee0e3',
              backgroundColor: 'white',
              color: '#646a73',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px',
              transition: 'all 0.2s',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.backgroundColor = '#f5f6f7';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.backgroundColor = 'white';
            }}
          >
            取消
          </button>
          <button
            onClick={handleConfirm}
            style={{
              padding: '8px 16px',
              border: 'none',
              backgroundColor: '#3370ff',
              color: 'white',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px',
              transition: 'all 0.2s',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.backgroundColor = '#295cdb';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.backgroundColor = '#3370ff';
            }}
          >
            确定
          </button>
        </div>
      </div>
    </div>
  );
};