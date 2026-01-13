
import React, { useState, useRef } from 'react';
import { LibraryItem, LibraryCategory } from '../types';
import { Book, Plus, X, Link as LinkIcon, Edit, Trash2, Image as ImageIcon, Save, Maximize2, Lock } from 'lucide-react';

interface LibraryViewProps {
  items: LibraryItem[];
  currentUser: any;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onSaveItem: (item: LibraryItem) => void;
  onDeleteItem: (itemId: string) => void;
  onNavigateToArticle: (articleId: string) => void;
}

const CATEGORIES: LibraryCategory[] = ['LOCATIONS', 'BESTIARY', 'THE FIGURES', 'ARTS & ARTIFACTS'];

const LibraryView: React.FC<LibraryViewProps> = ({ items, currentUser, selectedId, onSelect, onSaveItem, onDeleteItem, onNavigateToArticle }) => {
  const [activeTab, setActiveTab] = useState<LibraryCategory>('LOCATIONS');
  
  // Local state for creating a NEW item (since it doesn't have an ID in 'items' yet)
  const [creatingItem, setCreatingItem] = useState<LibraryItem | null>(null);

  const filteredItems = items.filter(i => i.category === activeTab);
  
  // Determine which item is currently active (Creation or Selection)
  const activeItem = creatingItem || (selectedId ? items.find(i => i.id === selectedId) : null);

  const handleCreate = () => {
      const newItem: LibraryItem = {
          id: 'lib_' + Math.random().toString(36).substr(2, 9),
          category: activeTab,
          name: '', 
          description: '',
          imageUrl: '',
          linkedArticleIds: []
      };
      setCreatingItem(newItem);
      onSelect(null); // Ensure no existing item is selected
  };

  const handleSaveAndClose = (item: LibraryItem) => {
      onSaveItem(item);
      setCreatingItem(null);
      onSelect(null);
  };

  const handleDeleteAndClose = (id: string) => {
      onDeleteItem(id);
      setCreatingItem(null);
      onSelect(null);
  };

  const handleClose = () => {
      setCreatingItem(null);
      onSelect(null);
  }

  return (
    <div className="animate-in fade-in pb-20">
        <h2 className="text-4xl font-display font-bold text-parchment-900 mb-6 flex items-center gap-2">
            <Book className="text-yellow-800" /> Great Library
        </h2>
        
        {/* TABS */}
        <div className="flex flex-wrap border-b-2 border-parchment-300 mb-8 gap-1">
            {CATEGORIES.map(cat => (
                <button
                    key={cat}
                    onClick={() => setActiveTab(cat)}
                    className={`px-4 py-2 font-display font-bold text-sm tracking-wider uppercase rounded-t-lg transition-colors ${
                        activeTab === cat 
                        ? 'bg-parchment-100 text-yellow-900 border-x-2 border-t-2 border-parchment-300 -mb-0.5' 
                        : 'text-parchment-500 hover:bg-parchment-200 hover:text-parchment-800'
                    }`}
                >
                    {cat}
                </button>
            ))}
            {/* Create Button */}
            {currentUser && (
                <button 
                    onClick={handleCreate}
                    className="ml-auto flex items-center gap-1 bg-yellow-700 text-white px-3 py-1 rounded text-xs font-bold uppercase hover:bg-yellow-800"
                >
                    <Plus size={14} /> Add Card
                </button>
            )}
        </div>

        {/* GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map(item => (
                <div 
                    key={item.id} 
                    onClick={() => onSelect(item.id)}
                    className="bg-parchment-100 border border-parchment-300 shadow-sm hover:shadow-md hover:border-yellow-600 transition-all rounded-sm flex flex-col overflow-hidden group cursor-pointer h-64 relative"
                >
                    {/* Preview Image */}
                    <div className="h-32 bg-parchment-200 w-full relative shrink-0 border-b border-parchment-300">
                        {item.imageUrl ? (
                            <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-parchment-400">
                                <ImageIcon size={24} opacity={0.5} />
                            </div>
                        )}
                        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 text-white p-1 rounded-full backdrop-blur-sm">
                            <Maximize2 size={14} />
                        </div>
                    </div>
                    {/* Preview Content */}
                    <div className="p-4">
                        <h3 className="font-display font-bold text-lg text-parchment-900 mb-1 truncate">{item.name || "Untitled Entry"}</h3>
                        <p className="font-serif text-sm text-parchment-600 line-clamp-3 leading-relaxed">
                            {item.description || "No description..."}
                        </p>
                    </div>
                </div>
            ))}
        </div>
        
        {filteredItems.length === 0 && (
            <div className="text-center py-12 opacity-50 italic text-parchment-600">
                This section of the library is empty.
            </div>
        )}

        {/* FULL SCREEN MODAL FOR CARD */}
        {activeItem && (
            <LibraryCardModal 
                item={activeItem}
                currentUser={currentUser}
                onSave={handleSaveAndClose}
                onDelete={handleDeleteAndClose}
                onClose={handleClose}
                onNavigate={(id) => { 
                    // Keep the current library item open in the history stack
                    // But for now, App.tsx handles preserving the ID in history.
                    // We just call the navigation function.
                    onNavigateToArticle(id); 
                }}
            />
        )}
    </div>
  );
};

const LibraryCardModal = ({ 
    item, 
    currentUser, 
    onSave, 
    onDelete, 
    onClose,
    onNavigate 
}: { 
    item: LibraryItem, 
    currentUser: any, 
    onSave: (i: LibraryItem) => void, 
    onDelete: (id: string) => void, 
    onClose: () => void,
    onNavigate: (id: string) => void
}) => {
    // If the item has no name (newly created), start in Edit mode automatically
    const [isEditing, setIsEditing] = useState(!item.name);
    
    // Edit States
    const [name, setName] = useState(item.name);
    const [desc, setDesc] = useState(item.description);
    const [linkIdsStr, setLinkIdsStr] = useState((item.linkedArticleIds || []).join(', '));
    const [imgUrl, setImgUrl] = useState(item.imageUrl || '');
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleSaveInternal = () => {
        const ids = linkIdsStr.split(',').map(s => s.trim()).filter(s => s.length > 0);
        onSave({
            ...item,
            name: name || "Untitled Entry",
            description: desc,
            linkedArticleIds: ids,
            imageUrl: imgUrl
        });
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                setImgUrl(ev.target?.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in">
            {/* Modal Container */}
            <div className="bg-parchment-100 w-full max-w-3xl max-h-[90vh] rounded-sm shadow-2xl border-2 border-parchment-400 overflow-y-auto relative custom-scrollbar flex flex-col">
                
                {/* Sticky Close Button (Always visible on top right while scrolling) */}
                <div className="sticky top-0 right-0 z-50 flex justify-end p-2 pointer-events-none">
                    <button 
                        onClick={onClose} 
                        className="pointer-events-auto bg-white/80 hover:bg-red-100 text-parchment-800 hover:text-red-600 p-2 rounded-full shadow-sm backdrop-blur-md transition-colors border border-parchment-200"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* TOP: IMAGE SECTION (Adaptive Size) */}
                <div className="w-full bg-parchment-200 border-b border-parchment-300 relative group shrink-0 -mt-12 py-8 flex justify-center min-h-[200px]">
                    <div className="relative w-auto h-auto max-w-full max-h-[500px] shadow-md border-4 border-parchment-100 rounded-sm overflow-hidden flex items-center justify-center">
                        {isEditing ? (
                            <div 
                                onClick={() => fileInputRef.current?.click()}
                                className="w-full h-full min-w-[300px] min-h-[200px] flex flex-col items-center justify-center cursor-pointer hover:bg-parchment-400/50 transition-colors bg-parchment-300"
                            >
                                {imgUrl ? (
                                    <img src={imgUrl} alt="Preview" className="w-auto h-auto max-w-full max-h-[500px] object-contain" />
                                ) : (
                                    <div className="text-parchment-600 flex flex-col items-center p-8">
                                        <ImageIcon size={48} className="mb-2 opacity-50" />
                                        <span className="text-xs font-bold uppercase text-center px-4">Click to Upload Image</span>
                                    </div>
                                )}
                                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
                                <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                                    <span className="bg-white/80 px-2 py-1 rounded text-xs font-bold shadow">Change Image</span>
                                </div>
                            </div>
                        ) : (
                            imgUrl ? (
                                <img src={imgUrl} alt={name} className="w-auto h-auto max-w-full max-h-[500px] object-contain" />
                            ) : (
                                <div className="w-full h-full min-w-[200px] min-h-[200px] flex items-center justify-center text-parchment-400 bg-parchment-300">
                                    <ImageIcon size={64} opacity={0.3} />
                                </div>
                            )
                        )}
                    </div>
                </div>

                {/* BOTTOM: CONTENT SECTION */}
                <div className="w-full p-6 bg-parchment-50 flex-1">
                    
                    {isEditing ? (
                        // --- EDIT MODE ---
                        <div className="space-y-4 flex flex-col">
                            <div>
                                <label className="block text-[10px] font-bold text-parchment-500 uppercase tracking-wider mb-1">Card Title</label>
                                <input 
                                    type="text" 
                                    value={name} 
                                    onChange={e => setName(e.target.value)} 
                                    className="w-full font-display font-bold text-2xl border border-parchment-300 rounded p-2 outline-none text-parchment-900 placeholder-parchment-300 bg-white"
                                    placeholder="Name of Entry..."
                                    autoFocus={!name}
                                />
                            </div>

                            <div className="flex-1 flex flex-col">
                                <label className="block text-[10px] font-bold text-parchment-500 uppercase tracking-wider mb-1">Description</label>
                                <textarea 
                                    value={desc} 
                                    onChange={e => setDesc(e.target.value)}
                                    // Massive height for description
                                    className="w-full text-lg font-serif border border-parchment-300 rounded p-4 h-[500px] outline-none resize-y bg-white text-parchment-800 leading-relaxed shadow-inner"
                                    placeholder="Write the full description here..."
                                />
                            </div>

                            <div>
                                <label className="block text-[10px] font-bold text-parchment-500 uppercase tracking-wider mb-1">Linked Chronicles (IDs)</label>
                                <div className="flex items-center gap-2 bg-white border border-parchment-300 rounded p-2">
                                    <LinkIcon size={16} className="text-parchment-500 shrink-0" />
                                    <input 
                                        type="text" 
                                        value={linkIdsStr} 
                                        onChange={e => setLinkIdsStr(e.target.value)} 
                                        className="text-sm font-mono w-full outline-none bg-white text-stone-900"
                                        placeholder="e.g. HMSH001, KCHR002"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-between pt-6 border-t border-parchment-200 mt-auto">
                                <button onClick={() => onDelete(item.id)} className="text-red-600 hover:bg-red-50 p-2 rounded flex items-center gap-2 text-xs font-bold uppercase"><Trash2 size={16} /> Delete</button>
                                <button onClick={handleSaveInternal} className="bg-yellow-700 text-white px-8 py-2 rounded text-xs font-bold uppercase hover:bg-yellow-800 flex items-center gap-2 shadow-lg"><Save size={16} /> Save</button>
                            </div>
                        </div>
                    ) : (
                        // --- VIEW MODE ---
                        <div className="flex flex-col h-full min-h-[300px]">
                            <div className="flex justify-between items-start mb-6">
                                <h2 className="font-display font-bold text-4xl text-parchment-900 border-b-2 border-parchment-200 pb-2 w-full leading-tight">{name}</h2>
                                {/* EDIT BUTTON: Visible ONLY if logged in */}
                                {currentUser && (
                                    <button 
                                        onClick={() => setIsEditing(true)}
                                        className="ml-4 text-parchment-400 hover:text-yellow-700 p-2 hover:bg-parchment-100 rounded-full transition-colors shrink-0"
                                        title="Edit Card"
                                    >
                                        <Edit size={24} />
                                    </button>
                                )}
                            </div>

                            <div className="font-serif text-xl text-parchment-900 leading-loose whitespace-pre-wrap break-words flex-1 pb-8 min-h-[200px]">
                                {desc || <span className="italic opacity-50">No details recorded.</span>}
                            </div>

                            {item.linkedArticleIds && item.linkedArticleIds.length > 0 && (
                                <div className="mt-auto pt-6 border-t-2 border-parchment-200 bg-parchment-50">
                                    <span className="text-xs font-bold text-parchment-500 uppercase tracking-widest block mb-3 flex items-center gap-2">
                                        <LinkIcon size={14} /> Related Chronicles
                                    </span>
                                    <div className="flex flex-wrap gap-3">
                                        {item.linkedArticleIds.map(id => (
                                            <button
                                                key={id}
                                                onClick={() => onNavigate(id)}
                                                className="flex items-center gap-2 text-sm font-bold text-blue-800 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded hover:bg-blue-100 transition-colors font-mono shadow-sm"
                                            >
                                                <Book size={14} /> {id}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default LibraryView;
