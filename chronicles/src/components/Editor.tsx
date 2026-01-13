
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ContentBlock, Topic, Article } from '../types';
import { Save, X, Hash, ArrowLeft, AlertCircle, Image as ImageIcon, Link, User, Tag, Bold, Italic, Underline, Book, List, ListOrdered, AlignLeft, AlignCenter, AlignRight, Quote, FileText } from 'lucide-react';

interface EditorProps {
  topic: Topic;
  existingArticles: Article[]; // To allow citation
  initialArticle?: Article | null; // For editing
  onSave: (title: string, narrator: string, preface: string, references: string, blocks: ContentBlock[], tags: string[]) => void;
  onCancel: () => void;
}

// Internal type for the editor's state
type EditorBlockState = {
  id: string;
  type: 'text' | 'variable' | 'image' | 'citation' | 'footnote' | 'quote';
  value: string | number; // For Text/Variable/Quote/Footnote
  label?: string; // For Variable, Citation, Footnote
  url?: string; // For Image
  caption?: string; // For Image
  refId?: string; // For Citation/Footnote
  refTitle?: string; // For Citation (Display Text)
  autoFocus?: boolean;
  isOpen?: boolean; // Controls if the special block starts open (editing)
};

const generateId = () => Math.random().toString(36).substr(2, 9);

// Helper to convert ContentBlock to EditorBlockState
const mapContentToEditorBlocks = (blocks: ContentBlock[]): EditorBlockState[] => {
    return blocks.map(b => {
        const id = generateId();
        const base = { isOpen: false }; // Existing content starts CLOSED (Preview mode)
        if (b.type === 'variable') {
            return { ...base, id, type: 'variable', value: b.value, label: b.label, refId: b.var_id };
        }
        if (b.type === 'image') {
            return { ...base, id, type: 'image', value: '', url: b.url, caption: b.caption };
        }
        if (b.type === 'citation') {
            return { ...base, id, type: 'citation', value: '', refTitle: b.refTitle, refId: b.refId, label: b.label };
        }
        if (b.type === 'footnote') {
            return { ...base, id, type: 'footnote', value: b.content, refId: b.refId, label: b.label };
        }
        // Try to detect Quote HTML and convert back to quote block
        if (b.type === 'text') {
            const quoteMatch = b.value.match(/<div style="border-left: 4px solid #aa834e; padding-left: 1rem; font-style: italic; color: #5c4432; margin: 1rem 0;">(.*?)<\/div>/);
            if (quoteMatch) {
                return { ...base, id, type: 'quote', value: quoteMatch[1] };
            }
            return { ...base, id, type: 'text', value: b.value };
        }
        return { ...base, id, type: 'text', value: '' };
    });
};

// --- Sub-components ---

// TextBlock: Standard text paragraph
const TextBlock = React.memo(({ 
  id, 
  initialValue, 
  autoFocus, 
  onUpdate,
  onSplitVariable,
  onSplitCitation, // #text#
  onSplitFootnote, // /text/
  onSplitImage,
  onSplitQuote
}: { 
  id: string;
  initialValue: string; 
  autoFocus?: boolean;
  onUpdate: (id: string, val: string) => void;
  onSplitVariable: (id: string, before: string, val: number, after: string) => void;
  onSplitCitation: (id: string, before: string, title: string, after: string) => void;
  onSplitFootnote: (id: string, before: string, content: string, after: string) => void;
  onSplitImage: (id: string, before: string, after: string) => void;
  onSplitQuote: (id: string, before: string, content: string, after: string) => void;
}) => {
  const spanRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (autoFocus && spanRef.current) {
      spanRef.current.focus();
      const range = document.createRange();
      range.selectNodeContents(spanRef.current);
      range.collapse(false);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
  }, [autoFocus]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLSpanElement>) => {
      if (e.key === 'Enter') {
          e.preventDefault();
          const selection = window.getSelection();
          if (!selection || !selection.rangeCount) return;
          const range = selection.getRangeAt(0);
          const br = document.createTextNode("\n");
          range.insertNode(br);
          range.setStartAfter(br);
          range.setEndAfter(br);
          selection.removeAllRanges();
          selection.addRange(range);
          if (spanRef.current) onUpdate(id, spanRef.current.innerText);
          return;
      }

      if (e.key === 'Tab') {
          e.preventDefault();
          const selection = window.getSelection();
          if (!selection || !selection.rangeCount) return;
          const range = selection.getRangeAt(0);
          const tabNode = document.createTextNode("\u00A0\u00A0\u00A0\u00A0");
          range.insertNode(tabNode);
          range.setStartAfter(tabNode);
          range.setEndAfter(tabNode);
          selection.removeAllRanges();
          selection.addRange(range);
          if (spanRef.current) onUpdate(id, spanRef.current.innerText);
      }
  };

  const handleInput = (e: React.FormEvent<HTMLSpanElement>) => {
    const text = e.currentTarget.innerText || ''; 
    
    if (text.match(/#quote(\s|\u00A0|\n)$/)) {
        const cleanText = text.replace(/#quote(\s|\u00A0|\n)$/, '');
        onSplitQuote(id, cleanText, '', '');
        return;
    }

    if (text.match(/#image(\s|\u00A0|\n)$/)) {
        const cleanText = text.replace(/#image(\s|\u00A0|\n)$/, '');
        onSplitImage(id, cleanText, '');
        return;
    }

    const quickRefMatch = text.match(/#(.+?)#(\s|\u00A0|\n)$/);
    if (quickRefMatch) {
        const titleContent = quickRefMatch[1];
        const beforeText = text.slice(0, quickRefMatch.index);
        onSplitCitation(id, beforeText, titleContent, '');
        return;
    }

    const footnoteMatch = text.match(/\/([^\/]+)\/(\s|\u00A0|\n)$/);
    if (footnoteMatch) {
        const content = footnoteMatch[1];
        const beforeText = text.slice(0, footnoteMatch.index);
        onSplitFootnote(id, beforeText, content, '');
        return;
    }

    const varMatch = text.match(/#(\d+)(\s|\u00A0|\n)$/);
    if (varMatch) {
        const numVal = parseInt(varMatch[1]);
        const beforeText = text.slice(0, varMatch.index);
        onSplitVariable(id, beforeText, numVal, '');
        return;
    }

    onUpdate(id, text);
  };

  return (
    <span
      ref={spanRef}
      data-block-id={id}
      contentEditable
      suppressContentEditableWarning
      className="outline-none inline-block min-w-[5px] min-h-[1.5em] align-baseline focus:bg-parchment-50/50 transition-colors empty:before:content-[attr(data-placeholder)] empty:before:text-parchment-300 break-words max-w-full"
      onInput={handleInput}
      onKeyDown={handleKeyDown}
      dangerouslySetInnerHTML={{ __html: initialValue }}
      data-placeholder=""
      style={{ whiteSpace: 'pre-wrap' }} 
    />
  );
}, (prev, next) => {
    return prev.id === next.id && prev.autoFocus === next.autoFocus; 
});

// QuoteBlock
const QuoteBlock = React.memo(({
  id,
  initialValue,
  autoFocus,
  onUpdate,
  onExit
}: {
  id: string;
  initialValue: string;
  autoFocus?: boolean;
  onUpdate: (id: string, val: string) => void;
  onExit: (id: string) => void;
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoFocus && ref.current) {
      ref.current.focus();
    }
  }, [autoFocus]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        onExit(id);
    }
    if (e.key === 'Backspace' && !e.currentTarget.textContent) {
        e.preventDefault();
        onExit(id); 
    }
  };

  return (
    <div className="flex my-4 group w-full">
        <div className="w-1 bg-parchment-500 rounded-full mr-4 opacity-50 group-hover:opacity-100 transition-opacity shrink-0"></div>
        <div
            ref={ref}
            contentEditable
            suppressContentEditableWarning
            className="flex-1 italic text-parchment-800 outline-none text-lg min-h-[1.5em] empty:before:content-['Quote...'] empty:before:text-parchment-400 break-words whitespace-pre-wrap"
            onInput={(e) => onUpdate(id, e.currentTarget.innerHTML)}
            onKeyDown={handleKeyDown}
            dangerouslySetInnerHTML={{ __html: initialValue }}
        />
    </div>
  );
}, (prev, next) => {
    return prev.id === next.id && prev.autoFocus === next.autoFocus;
});

// --- INTERACTIVE WRAPPERS ---
const InteractiveBlockWrapper = ({ children, preview, onRemove, initiallyOpen = false }: { children: React.ReactNode, preview: React.ReactNode, onRemove: () => void, initiallyOpen?: boolean }) => {
    const [isEditing, setIsEditing] = useState(initiallyOpen);
    const handleDoubleClick = (e: React.MouseEvent) => { e.stopPropagation(); setIsEditing(true); };
    if (!isEditing) {
        return ( <span onDoubleClick={handleDoubleClick} className="cursor-pointer hover:bg-yellow-100/50 rounded px-1 transition-colors inline-block align-baseline break-words whitespace-pre-wrap" title="Double click to edit">{preview}</span> );
    }
    return (
        <span className="inline-flex align-baseline mx-1 p-2 bg-white border border-parchment-300 rounded shadow-lg z-10 relative items-start gap-2 animate-in zoom-in duration-75 max-w-full">
            {children}
            <div className="flex flex-col gap-1 shrink-0">
              <button onClick={(e) => { e.stopPropagation(); setIsEditing(false); }} className="bg-green-100 hover:bg-green-200 text-green-800 p-1 rounded text-[10px] font-bold uppercase" title="Finish Editing">OK</button>
              <button type="button" onClick={(e) => { e.stopPropagation(); onRemove(); }} className="text-gray-400 hover:text-red-500 cursor-pointer p-1" title="Remove"><X size={14} /></button>
            </div>
        </span>
    );
};

const VariableBlock: React.FC<{ value: number; label: string; onChangeValue: (v: number) => void; onChangeLabel: (l: string) => void; onRemove: () => void; isOpen?: boolean }> = ({ value, label, onChangeValue, onChangeLabel, onRemove, isOpen }) => {
  return (
    <InteractiveBlockWrapper onRemove={onRemove} initiallyOpen={isOpen} preview={<span className="font-bold text-blue-800 border-b-2 border-dashed border-blue-300">{value}</span>}>
        <span className="text-blue-400 font-bold text-xs mt-1">#</span>
        <input type="number" className="border border-blue-200 rounded px-1 w-16 text-center font-bold text-stone-900 outline-none text-sm bg-white" value={isNaN(value) ? '' : value} onChange={(e) => onChangeValue(parseFloat(e.target.value))} placeholder="#" autoFocus />
        <input type="text" className="border border-blue-200 rounded px-1 text-sm text-stone-800 outline-none w-32 placeholder-blue-300 bg-white" placeholder="Label..." value={label} onChange={(e) => onChangeLabel(e.target.value)} />
    </InteractiveBlockWrapper>
  );
};

const LinkBlockComp: React.FC<{ title: string; refId: string; label: string; onChangeTitle: (v: string) => void; onChangeId: (v: string) => void; onChangeLabel: (v: string) => void; onRemove: () => void; isOpen?: boolean }> = ({ title, refId, label, onChangeTitle, onChangeId, onChangeLabel, onRemove, isOpen }) => {
  return (
    <InteractiveBlockWrapper onRemove={onRemove} initiallyOpen={isOpen} preview={<span className="font-bold text-blue-800 border-b border-dashed border-blue-300">{title}</span>}>
        <div className="flex flex-col gap-1 items-start">
             <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-1 rounded uppercase">Wiki Link</span>
             <input type="text" className="border border-parchment-300 rounded px-2 py-1 w-48 font-bold text-stone-900 outline-none text-sm placeholder-stone-400 bg-white" placeholder="Display Text" value={title} onChange={(e) => onChangeTitle(e.target.value)} autoFocus />
            <textarea className="border border-parchment-300 rounded px-2 py-1 w-48 text-xs text-stone-900 outline-none placeholder-stone-400 min-h-[3em] resize-y bg-white" placeholder="Tooltip Label / Description" value={label} onChange={(e) => onChangeLabel(e.target.value)} />
            <input type="text" className="border border-parchment-300 rounded px-2 py-1 w-48 text-xs font-mono text-stone-900 outline-none placeholder-stone-400 bg-white" placeholder="Target ID (e.g. H123001)" value={refId} onChange={(e) => onChangeId(e.target.value)} />
        </div>
    </InteractiveBlockWrapper>
  );
};

const FootnoteBlockComp: React.FC<{ content: string; refId: string; label: string; onChangeContent: (v: string) => void; onChangeId: (v: string) => void; onChangeLabel: (v: string) => void; onRemove: () => void; isOpen?: boolean }> = ({ content, refId, label, onChangeContent, onChangeId, onChangeLabel, onRemove, isOpen }) => {
    return (
        <InteractiveBlockWrapper onRemove={onRemove} initiallyOpen={isOpen} preview={<span>{content}<sup className="font-bold text-xs">[ref]</sup></span>}>
            <div className="flex flex-col gap-1 items-start">
                 <span className="text-[10px] font-bold text-parchment-600 bg-parchment-100 px-1 rounded uppercase">Footnote</span>
                <input type="text" className="border border-parchment-300 rounded px-2 py-1 w-48 text-stone-900 outline-none text-sm font-bold placeholder-stone-400 bg-white" placeholder="Citation Content" value={content} onChange={(e) => onChangeContent(e.target.value)} autoFocus />
                <textarea className="border border-parchment-300 rounded px-2 py-1 w-48 text-xs text-stone-900 outline-none placeholder-stone-400 min-h-[3em] resize-y bg-white" placeholder="Extended Note / Details" value={label} onChange={(e) => onChangeLabel(e.target.value)} />
                <input type="text" className="border border-parchment-300 rounded px-2 py-1 w-48 text-xs font-mono text-stone-900 outline-none placeholder-stone-400 bg-white" placeholder="Target ID (Optional)" value={refId} onChange={(e) => onChangeId(e.target.value)} />
            </div>
        </InteractiveBlockWrapper>
    );
};

const ImageBlockComp: React.FC<{ url: string; caption: string; onChangeCaption: (val: string) => void; onRemove: () => void; }> = ({ url, caption, onChangeCaption, onRemove }) => (
  <div contentEditable={false} className="block my-4 p-2 bg-parchment-100 border border-parchment-300 rounded relative group">
    <div className="flex justify-center"><img src={url} alt="Uploaded content" className="max-h-64 rounded border border-parchment-300" /></div>
    <div className="mt-2 text-center w-full"><input type="text" placeholder="Image name / caption..." value={caption} onChange={(e) => onChangeCaption(e.target.value)} className="bg-transparent border-b border-dashed border-parchment-400 text-center w-3/4 outline-none text-xs text-parchment-700 italic placeholder-parchment-400 focus:border-yellow-600" /></div>
    <button onClick={onRemove} className="absolute top-2 right-2 bg-white/80 p-1 rounded-full text-red-600 hover:bg-red-50" title="Remove Image"><X size={16} /></button>
  </div>
);

// --- Main Editor ---

const Editor: React.FC<EditorProps> = ({ topic, existingArticles, initialArticle, onSave, onCancel }) => {
  const [title, setTitle] = useState(initialArticle?.title || '');
  const [narrator, setNarrator] = useState(initialArticle?.narratorIdentity || '');
  const [preface, setPreface] = useState(initialArticle?.preface || '');
  const [references, setReferences] = useState(initialArticle?.references || '');
  const [tags, setTags] = useState<string>(initialArticle?.tags.map(t => `#${t}`).join(' ') || '');

  // State for Blocks
  const [blocks, setBlocks] = useState<EditorBlockState[]>([
    { id: generateId(), type: 'text', value: '', autoFocus: true }
  ]);

  // Load initial article content
  useEffect(() => {
    if (initialArticle && initialArticle.content) {
        setBlocks(mapContentToEditorBlocks(initialArticle.content));
    }
  }, [initialArticle]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingImageIndex = useRef<number | null>(null);

  // Formatting Helper
  const applyFormat = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
  };

  const updateBlock = useCallback((id: string, value: string) => {
    setBlocks(prev => prev.map(b => b.id === id ? { ...b, value } : b));
  }, []);

  // --- SPLIT HELPERS ---
  const handleSplitVariable = useCallback((id: string, before: string, val: number, after: string) => {
    setBlocks(prev => {
        const idx = prev.findIndex(b => b.id === id);
        if (idx === -1) return prev;
        const newBlocks: EditorBlockState[] = [{ id: generateId(), type: 'text', value: before }, { id: generateId(), type: 'variable', value: val, label: 'Value', isOpen: true }, { id: generateId(), type: 'text', value: after, autoFocus: true }];
        const res = [...prev]; res.splice(idx, 1, ...newBlocks); return res;
    });
  }, []);

  const handleSplitCitation = useCallback((id: string, before: string, title: string, after: string) => {
    setBlocks(prev => {
        const idx = prev.findIndex(b => b.id === id);
        if (idx === -1) return prev;
        const newBlocks: EditorBlockState[] = [{ id: generateId(), type: 'text', value: before }, { id: generateId(), type: 'citation', value: '', refTitle: title, refId: '', label: 'Label', isOpen: true }, { id: generateId(), type: 'text', value: after, autoFocus: true }];
        const res = [...prev]; res.splice(idx, 1, ...newBlocks); return res;
    });
  }, []);

  const handleSplitFootnote = useCallback((id: string, before: string, content: string, after: string) => {
      setBlocks(prev => {
          const idx = prev.findIndex(b => b.id === id);
          if (idx === -1) return prev;
          const newBlocks: EditorBlockState[] = [{ id: generateId(), type: 'text', value: before }, { id: generateId(), type: 'footnote', value: content, refId: '', label: 'Label', isOpen: true }, { id: generateId(), type: 'text', value: after, autoFocus: true }];
          const res = [...prev]; res.splice(idx, 1, ...newBlocks); return res;
      });
  }, []);

  const handleSplitQuote = useCallback((id: string, before: string, content: string, after: string) => {
    setBlocks(prev => {
        const idx = prev.findIndex(b => b.id === id);
        if (idx === -1) return prev;
        const newBlocks: EditorBlockState[] = [{ id: generateId(), type: 'text', value: before }, { id: generateId(), type: 'quote', value: content || '' }, { id: generateId(), type: 'text', value: after, autoFocus: after.length === 0 && content.length > 0 ? false : true }];
        if (!content) { newBlocks[1].autoFocus = true; newBlocks[2].autoFocus = false; }
        const res = [...prev]; res.splice(idx, 1, ...newBlocks); return res;
    });
  }, []);

  const handleSplitImage = useCallback((id: string, before: string, after: string) => {
      setBlocks(prev => {
          const idx = prev.findIndex(b => b.id === id);
          if (idx === -1) return prev;
          pendingImageIndex.current = idx + 1;
          const newBlocks: EditorBlockState[] = [{ id: generateId(), type: 'text', value: before }, { id: generateId(), type: 'text', value: after, autoFocus: true }];
          const res = [...prev]; res.splice(idx, 1, ...newBlocks); return res;
      });
      setTimeout(() => fileInputRef.current?.click(), 50);
  }, []);

  const handleQuoteExit = useCallback((id: string) => {
      setBlocks(prev => {
          const idx = prev.findIndex(b => b.id === id);
          if (idx === -1) return prev;
          const newBlock = { id: generateId(), type: 'text' as const, value: '', autoFocus: true };
          const res = [...prev]; res.splice(idx + 1, 0, newBlock); return res;
      });
  }, []);

  // --- TOOLBAR HANDLERS ---
  const getSelectionBlockInfo = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    let node = sel.anchorNode;
    while (node && node.nodeType !== Node.ELEMENT_NODE) { node = node.parentNode; }
    if (sel.anchorNode?.nodeType === Node.TEXT_NODE) { node = sel.anchorNode.parentElement; }
    let blockElem = node as HTMLElement;
    while(blockElem && !blockElem.dataset?.blockId && blockElem.tagName !== 'DIV') { blockElem = blockElem.parentElement as HTMLElement; }
    if (blockElem && blockElem.dataset?.blockId) {
        const id = blockElem.dataset.blockId;
        const range = sel.getRangeAt(0);
        const selectedText = range.toString();
        const fullText = blockElem.innerText; 
        const startIdx = fullText.indexOf(selectedText);
        if (startIdx === -1) return { id, before: fullText, selectedText: '', after: '' }; 
        const before = fullText.slice(0, startIdx);
        const after = fullText.slice(startIdx + selectedText.length);
        return { id, before, selectedText, after };
    }
    return null;
  };

  const handleToolbarQuote = (e: React.MouseEvent) => {
    e.preventDefault(); const info = getSelectionBlockInfo();
    if (info && info.selectedText) { handleSplitQuote(info.id, info.before, info.selectedText, info.after); } 
    else if (info) { handleSplitQuote(info.id, info.before, '', info.after); } 
    else { setBlocks(prev => [ ...prev, { id: generateId(), type: 'quote', value: '', autoFocus: true }, { id: generateId(), type: 'text', value: '' } ]); }
  };

  const handleManualVariable = (e: React.MouseEvent) => {
      e.preventDefault(); const info = getSelectionBlockInfo();
      if (info && info.selectedText) { const numVal = parseFloat(info.selectedText); const value = isNaN(numVal) ? 0 : numVal; handleSplitVariable(info.id, info.before, value, info.after); } 
      else { setBlocks(prev => [ ...prev, { id: generateId(), type: 'variable', value: 0, label: 'Value', isOpen: true }, { id: generateId(), type: 'text', value: ' ', autoFocus: true } ]); }
  };

  const handleManualCitation = (e: React.MouseEvent) => {
    e.preventDefault(); const info = getSelectionBlockInfo();
    if (info && info.selectedText) { handleSplitCitation(info.id, info.before, info.selectedText, info.after); } 
    else { setBlocks(prev => [ ...prev, { id: generateId(), type: 'citation', value: '', refTitle: '', refId: '', label: 'Label', isOpen: true }, { id: generateId(), type: 'text', value: ' ', autoFocus: true } ]); }
  };

  const handleManualFootnote = (e: React.MouseEvent) => {
      e.preventDefault(); const info = getSelectionBlockInfo();
      if (info && info.selectedText) { handleSplitFootnote(info.id, info.before, info.selectedText, info.after); } 
      else { setBlocks(prev => [ ...prev, { id: generateId(), type: 'footnote', value: '', refId: '', label: 'Label', isOpen: true }, { id: generateId(), type: 'text', value: ' ', autoFocus: true } ]); }
  };

  const addImage = () => { pendingImageIndex.current = null; if (fileInputRef.current) fileInputRef.current.click(); };

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
        const url = event.target?.result as string;
        setBlocks(prev => {
            const newImageBlock: EditorBlockState = { id: generateId(), type: 'image', value: '', url: url, caption: file.name };
            const result = [...prev];
            if (pendingImageIndex.current !== null) { result.splice(pendingImageIndex.current, 0, newImageBlock); pendingImageIndex.current = null; } 
            else { result.push(newImageBlock); result.push({ id: generateId(), type: 'text', value: '', autoFocus: true }); }
            return result;
        });
    };
    reader.readAsDataURL(file); e.target.value = '';
  };

  const removeBlock = (id: string) => { setBlocks(prev => prev.filter(b => b.id !== id)); };

  const handleSave = () => {
    if (!title.trim() || !narrator.trim()) return;
    
    const contentBlocks: ContentBlock[] = blocks.map((b): ContentBlock | null => {
      if (b.type === 'variable') { const vId = (b as any).refId || b.id; return { type: 'variable', value: Number(b.value), label: b.label || 'Value', var_id: vId }; }
      if (b.type === 'image') { return { type: 'image', url: b.url || '', caption: b.caption || '' }; }
      if (b.type === 'citation') { return { type: 'citation', refId: b.refId ? b.refId.trim() : '', refTitle: b.refTitle || 'Link', label: b.label || '' }; }
      if (b.type === 'footnote') { return { type: 'footnote', content: String(b.value), refId: b.refId ? b.refId.trim() : '', label: b.label }; }
      if (b.type === 'quote') { const quoteHTML = `<div style="border-left: 4px solid #aa834e; padding-left: 1rem; font-style: italic; color: #5c4432; margin: 1rem 0;">${b.value}</div>`; return { type: 'text', value: quoteHTML }; }
      if (b.type === 'text') { return { type: 'text', value: String(b.value) }; }
      return null;
    }).filter((b): b is ContentBlock => b !== null);

    const tagList = tags.split(' ').filter(t => t.startsWith('#'));

    onSave(title, narrator, preface, references, contentBlocks, tagList);
  };

  const handleContainerClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && blocks.length > 0) { }
  };

  return (
    <div className="bg-white h-full flex flex-col relative border-l border-parchment-300 shadow-2xl">
      
      <input type="file" ref={fileInputRef} onChange={handleImageFile} className="hidden" accept="image/*" />

      {/* Toolbar: Fixed at Top of Flex Container */}
      <div className="bg-parchment-100/95 backdrop-blur-sm p-2 border-b border-parchment-300 flex justify-between items-center shadow-md flex-none z-50">
        <div className="flex items-center gap-2">
            <button onClick={onCancel} className="p-2 hover:bg-parchment-200 rounded text-parchment-800 transition-colors"><ArrowLeft size={20} /></button>
            <h2 className="font-display font-bold text-parchment-900 ml-2 hidden lg:block">{initialArticle ? `Edit Scroll: ${initialArticle.title}` : `New Scroll: ${topic.title}`}</h2>
        </div>
        
        <div className="flex flex-wrap items-center gap-1 bg-white border border-parchment-300 rounded px-2 py-1 shadow-inner relative">
            <button onMouseDown={(e) => { e.preventDefault(); applyFormat('bold'); }} className="p-1.5 hover:bg-parchment-100 rounded text-parchment-800" title="Bold"><Bold size={16} /></button>
            <button onMouseDown={(e) => { e.preventDefault(); applyFormat('italic'); }} className="p-1.5 hover:bg-parchment-100 rounded text-parchment-800" title="Italic"><Italic size={16} /></button>
            <button onMouseDown={(e) => { e.preventDefault(); applyFormat('underline'); }} className="p-1.5 hover:bg-parchment-100 rounded text-parchment-800" title="Underline"><Underline size={16} /></button>
            <div className="w-px h-4 bg-parchment-300 mx-1"></div>
            <button onMouseDown={(e) => { e.preventDefault(); applyFormat('justifyLeft'); }} className="p-1.5 hover:bg-parchment-100 rounded text-parchment-800" title="Align Left"><AlignLeft size={16} /></button>
            <button onMouseDown={(e) => { e.preventDefault(); applyFormat('justifyCenter'); }} className="p-1.5 hover:bg-parchment-100 rounded text-parchment-800" title="Align Center"><AlignCenter size={16} /></button>
            <button onMouseDown={(e) => { e.preventDefault(); applyFormat('justifyRight'); }} className="p-1.5 hover:bg-parchment-100 rounded text-parchment-800" title="Align Right"><AlignRight size={16} /></button>
            <div className="w-px h-4 bg-parchment-300 mx-1"></div>
            <button onMouseDown={(e) => { e.preventDefault(); applyFormat('insertUnorderedList'); }} className="p-1.5 hover:bg-parchment-100 rounded text-parchment-800" title="Bullet List"><List size={16} /></button>
            <button onMouseDown={(e) => { e.preventDefault(); applyFormat('insertOrderedList'); }} className="p-1.5 hover:bg-parchment-100 rounded text-parchment-800" title="Numbered List"><ListOrdered size={16} /></button>
            <button onMouseDown={handleToolbarQuote} className="p-1.5 hover:bg-parchment-100 rounded text-parchment-800" title="Quote (#quote)"><Quote size={16} /></button>
            <div className="w-px h-4 bg-parchment-300 mx-1"></div>
            <button onClick={addImage} className="p-1.5 hover:bg-parchment-100 rounded text-parchment-800" title="Add Image (#image)"><ImageIcon size={16} /></button>
            <button onClick={handleManualVariable} className="p-1.5 hover:bg-parchment-100 rounded text-parchment-800" title="Add Living Number (#123)"><Hash size={16} /></button>
            <button onClick={handleManualCitation} className="p-1.5 hover:bg-parchment-100 rounded text-parchment-800" title="Wiki Link (#text#)"><Link size={16} /></button>
            <button onClick={handleManualFootnote} className="p-1.5 hover:bg-parchment-100 rounded text-parchment-800" title="Footnote (/text/)"><FileText size={16} /></button>
        </div>

        <div className="flex gap-2">
             <button onClick={handleSave} disabled={!title || !narrator} className="flex items-center gap-2 px-3 py-1.5 bg-yellow-700 hover:bg-yellow-800 text-white rounded shadow font-bold text-xs uppercase tracking-wider disabled:opacity-50">
                <Save size={18} /> <span className="hidden sm:inline">Publish</span>
            </button>
        </div>
      </div>

      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto p-8 md:p-12 custom-scrollbar bg-white">
        <div className="max-w-4xl mx-auto w-full flex flex-col">
            {/* Metadata Inputs */}
            <div className="mb-10 space-y-6 bg-parchment-50 p-6 rounded border border-parchment-200">
                {/* Title */}
                <div>
                <label className="block text-xs font-bold text-parchment-500 uppercase tracking-wider mb-1">Scroll Title</label>
                <input type="text" placeholder="The Title of Your Chronicle..." className="w-full text-4xl font-display font-bold placeholder-parchment-300 border-b-2 border-parchment-200 focus:border-yellow-600 outline-none pb-2 text-parchment-900 bg-transparent transition-colors" value={title} onChange={e => setTitle(e.target.value)} autoFocus />
                </div>

                {/* Narrator */}
                <div className="bg-parchment-100/50 p-4 rounded border border-parchment-200">
                    <div className="flex items-center gap-2 mb-2 text-parchment-500"><User size={16} /><span className="text-xs font-bold uppercase tracking-wider">Scribe Identity & Perspective</span></div>
                    <div className="space-y-3">
                        <input type="text" placeholder="Name of the observer..." className="w-full text-lg font-serif font-bold text-parchment-900 bg-transparent border-b border-parchment-300 focus:border-yellow-600 outline-none placeholder-parchment-300 pb-1" value={narrator} onChange={e => setNarrator(e.target.value)} />
                        <textarea placeholder="Describe the context: Who are you? Why are you writing this? What are your biases? (This becomes the POV/Preface)" className="w-full p-2 text-base font-serif italic text-parchment-800 bg-white/50 border border-parchment-200 rounded focus:border-yellow-600 outline-none resize-none h-24" value={preface} onChange={e => setPreface(e.target.value)} />
                    </div>
                </div>

                {/* Tags */}
                <div className="flex items-center gap-3">
                <Tag className="text-parchment-400" size={20} />
                <div className="flex-1">
                    <label className="block text-xs font-bold text-parchment-500 uppercase tracking-wider mb-1">Hashtags</label>
                    <input type="text" placeholder="#wars #magic #timeline (Space separated)" className="w-full text-base font-serif text-blue-800 placeholder-blue-200 border-b border-parchment-200 focus:border-blue-300 outline-none pb-1 bg-transparent transition-colors" value={tags} onChange={e => setTags(e.target.value)} />
                </div>
                </div>
                
                <div className="text-xs text-parchment-500 pt-2 flex items-start gap-2 border-t border-parchment-200 border-dashed">
                    <AlertCircle size={14} className="mt-0.5 shrink-0" />
                    <span><strong>#text#</strong> for Wiki Links, <strong>/text/</strong> for Footnotes, <strong>#123</strong> for Variables.<br/>Double-click special blocks to edit their details.</span>
                </div>
            </div>

            {/* Dynamic Editor Area */}
            <div onClick={handleContainerClick} className="font-serif leading-loose text-justify text-parchment-900 min-h-[400px] cursor-text mb-12 p-2 border-l border-transparent hover:border-parchment-200 w-full" style={{ fontSize: '1.125rem' }}>
                {blocks.map((block) => (
                    <React.Fragment key={block.id}>
                        {block.type === 'text' && <TextBlock id={block.id} initialValue={block.value as string} autoFocus={block.autoFocus} onUpdate={updateBlock} onSplitVariable={handleSplitVariable} onSplitCitation={handleSplitCitation} onSplitFootnote={handleSplitFootnote} onSplitImage={handleSplitImage} onSplitQuote={handleSplitQuote} />}
                        {block.type === 'quote' && <QuoteBlock id={block.id} initialValue={block.value as string} autoFocus={block.autoFocus} onUpdate={updateBlock} onExit={handleQuoteExit} />}
                        {block.type === 'variable' && <VariableBlock value={Number(block.value)} label={block.label || ''} isOpen={block.isOpen} onChangeValue={(v) => { setBlocks(prev => prev.map(b => b.id === block.id ? { ...b, value: v } : b)); }} onChangeLabel={(l) => { setBlocks(prev => prev.map(b => b.id === block.id ? { ...b, label: l } : b)); }} onRemove={() => removeBlock(block.id)} />}
                        {block.type === 'image' && <ImageBlockComp url={block.url || ''} caption={block.caption || ''} onChangeCaption={(val) => { setBlocks(prev => prev.map(b => b.id === block.id ? { ...b, caption: val } : b)); }} onRemove={() => removeBlock(block.id)} />}
                        {block.type === 'citation' && <LinkBlockComp title={block.refTitle || ''} refId={block.refId || ''} label={block.label || ''} isOpen={block.isOpen} onChangeTitle={(v) => { setBlocks(prev => prev.map(b => b.id === block.id ? { ...b, refTitle: v } : b)); }} onChangeId={(v) => { setBlocks(prev => prev.map(b => b.id === block.id ? { ...b, refId: v } : b)); }} onChangeLabel={(v) => { setBlocks(prev => prev.map(b => b.id === block.id ? { ...b, label: v } : b)); }} onRemove={() => removeBlock(block.id)} />}
                        {block.type === 'footnote' && <FootnoteBlockComp content={String(block.value)} refId={block.refId || ''} label={block.label || ''} isOpen={block.isOpen} onChangeContent={(v) => { setBlocks(prev => prev.map(b => b.id === block.id ? { ...b, value: v } : b)); }} onChangeId={(v) => { setBlocks(prev => prev.map(b => b.id === block.id ? { ...b, refId: v } : b)); }} onChangeLabel={(v) => { setBlocks(prev => prev.map(b => b.id === block.id ? { ...b, label: v } : b)); }} onRemove={() => removeBlock(block.id)} />}
                    </React.Fragment>
                ))}
            </div>
            
            {/* Footer */}
            <div className="space-y-4">
                <div className="bg-parchment-50 p-6 rounded border border-parchment-200">
                    <label className="block text-xs font-bold text-parchment-500 uppercase tracking-wider mb-2 flex items-center gap-2"><Book size={14} /> References / Further Reading / External Links</label>
                    <textarea placeholder="List your external sources, URLs, or additional notes here..." className="w-full p-4 bg-transparent border border-parchment-300 rounded focus:border-yellow-600 outline-none font-serif text-sm h-32 text-parchment-900" value={references} onChange={(e) => setReferences(e.target.value)} />
                </div>
            </div>

            {/* Publish Button */}
            <div className="mt-auto pt-6 border-t border-parchment-200 pb-12">
                <button onClick={handleSave} disabled={!title || !narrator} className="w-full flex items-center justify-center gap-3 bg-yellow-700 hover:bg-yellow-800 disabled:bg-parchment-400 disabled:cursor-not-allowed text-white py-4 rounded shadow-lg transition-all transform hover:-translate-y-1 font-display font-bold text-lg uppercase tracking-widest">
                    <Save size={24} /> {initialArticle ? 'Update Scroll' : 'Publish to Archives'}
                </button>
                <p className="text-center text-xs text-parchment-500 mt-2 italic">By publishing, you agree that this history is subjective and open to interpretation.</p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Editor;
