import React, { useEffect, useRef } from 'react';
import { Button, Divider, Space, Tooltip } from 'antd';
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  RemoveFormatting,
  Underline,
} from 'lucide-react';

interface RichWordEditorProps {
  value: string;
  onChange: (html: string) => void;
  readOnly?: boolean;
  placeholder?: string;
}

export function stripHtmlToText(html: string): string {
  if (!html) return '';
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim();
}

export const RichWordEditor: React.FC<RichWordEditorProps> = ({
  value,
  onChange,
  readOnly = false,
  placeholder = 'Nhập kịch bản, nội dung chương trình, biên bản họp, lưu ý phối hợp...',
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (el.innerHTML !== value) {
      el.innerHTML = value || '';
    }
  }, [value]);

  const exec = (command: string, commandValue?: string) => {
    if (readOnly) return;
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const handleInsertLink = () => {
    if (readOnly) return;
    const url = window.prompt('Nhập đường dẫn liên kết (URL):', 'https://');
    if (url && url.trim()) {
      exec('createLink', url.trim());
    }
  };

  if (readOnly) {
    return (
      <div
        style={{
          minHeight: 220,
          padding: '18px 22px',
          borderRadius: 12,
          border: '1px solid var(--border-subtle)',
          background: 'var(--surface-subtle)',
          lineHeight: 1.7,
          fontSize: 14,
        }}
      >
        {value && stripHtmlToText(value) ? (
          <div dangerouslySetInnerHTML={{ __html: value }} />
        ) : (
          <span style={{ color: 'var(--text-secondary)' }}>
            Chưa có nội dung soạn thảo cho hoạt động này.
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      style={{
        border: '1px solid var(--border-subtle)',
        borderRadius: 12,
        overflow: 'hidden',
        background: 'var(--surface-bg)',
      }}
    >
      {/* Word-like Formatting Toolbar */}
      <div
        style={{
          padding: '8px 12px',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'var(--surface-subtle)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 4,
        }}
      >
        <Space size={4}>
          <Tooltip title="Tiêu đề lớn (H2)">
            <Button
              size="small"
              type="text"
              icon={<Heading2 size={15} />}
              onMouseDown={(e) => {
                e.preventDefault();
                exec('formatBlock', '<h2>');
              }}
            />
          </Tooltip>
          <Tooltip title="Tiêu đề nhỏ (H3)">
            <Button
              size="small"
              type="text"
              icon={<Heading3 size={15} />}
              onMouseDown={(e) => {
                e.preventDefault();
                exec('formatBlock', '<h3>');
              }}
            />
          </Tooltip>
        </Space>

        <Divider type="vertical" style={{ margin: '0 4px' }} />

        <Space size={4}>
          <Tooltip title="In đậm (Ctrl+B)">
            <Button
              size="small"
              type="text"
              icon={<Bold size={15} />}
              onMouseDown={(e) => {
                e.preventDefault();
                exec('bold');
              }}
            />
          </Tooltip>
          <Tooltip title="In nghiêng (Ctrl+I)">
            <Button
              size="small"
              type="text"
              icon={<Italic size={15} />}
              onMouseDown={(e) => {
                e.preventDefault();
                exec('italic');
              }}
            />
          </Tooltip>
          <Tooltip title="Gạch chân (Ctrl+U)">
            <Button
              size="small"
              type="text"
              icon={<Underline size={15} />}
              onMouseDown={(e) => {
                e.preventDefault();
                exec('underline');
              }}
            />
          </Tooltip>
        </Space>

        <Divider type="vertical" style={{ margin: '0 4px' }} />

        <Space size={4}>
          <Tooltip title="Danh sách chấm">
            <Button
              size="small"
              type="text"
              icon={<List size={15} />}
              onMouseDown={(e) => {
                e.preventDefault();
                exec('insertUnorderedList');
              }}
            />
          </Tooltip>
          <Tooltip title="Danh sách đánh số">
            <Button
              size="small"
              type="text"
              icon={<ListOrdered size={15} />}
              onMouseDown={(e) => {
                e.preventDefault();
                exec('insertOrderedList');
              }}
            />
          </Tooltip>
        </Space>

        <Divider type="vertical" style={{ margin: '0 4px' }} />

        <Space size={4}>
          <Tooltip title="Chèn liên kết">
            <Button
              size="small"
              type="text"
              icon={<Link2 size={15} />}
              onMouseDown={(e) => {
                e.preventDefault();
                handleInsertLink();
              }}
            />
          </Tooltip>
          <Tooltip title="Xóa định dạng">
            <Button
              size="small"
              type="text"
              icon={<RemoveFormatting size={15} />}
              onMouseDown={(e) => {
                e.preventDefault();
                exec('removeFormat');
              }}
            />
          </Tooltip>
        </Space>
      </div>

      {/* Editable Document Canvas */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={(e) => onChange((e.currentTarget as HTMLDivElement).innerHTML)}
        style={{
          minHeight: 300,
          maxHeight: '52vh',
          overflowY: 'auto',
          padding: '18px 24px',
          outline: 'none',
          lineHeight: 1.7,
          fontSize: 14,
        }}
      />
    </div>
  );
};
