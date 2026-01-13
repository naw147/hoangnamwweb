
import React, { useState } from 'react';
import { Lock, Save, Edit3, X } from 'lucide-react';

interface AdminSectionProps {
    label: string;
    content: string;
    isFixedLabel?: boolean; // If true, label cannot be edited
    onSave: (label: string, content: string) => void;
    placeholder?: string;
    warningMessage?: string;
}

const AdminSection: React.FC<AdminSectionProps> = ({ 
    label, 
    content, 
    isFixedLabel = false, 
    onSave,
    placeholder,
    warningMessage
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [password, setPassword] = useState('');
    const [editLabel, setEditLabel] = useState(label);
    const [editContent, setEditContent] = useState(content);
    const [error, setError] = useState('');

    const handleUnlock = () => {
        if (password === '14072006') {
            setShowPassword(false);
            setIsEditing(true);
            setError('');
            setPassword('');
        } else {
            setError('Incorrect password.');
        }
    };

    const handleSave = () => {
        onSave(editLabel, editContent);
        setIsEditing(false);
    };

    if (showPassword) {
        return (
            <div className="bg-white p-4 rounded border border-parchment-300 shadow-sm mb-4 animate-in fade-in">
                <h4 className="text-xs font-bold text-parchment-800 uppercase mb-2 flex items-center gap-1">
                    <Lock size={12}/> Security Check
                </h4>
                <input 
                    type="password"
                    placeholder="Enter Master Password..."
                    className="w-full p-2 border border-parchment-300 rounded text-sm mb-2 outline-none focus:border-red-600"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleUnlock()}
                    autoFocus
                />
                {error && <p className="text-xs text-red-600 font-bold mb-2">{error}</p>}
                <div className="flex justify-end gap-2">
                    <button onClick={() => { setShowPassword(false); setError(''); }} className="text-xs text-parchment-600 hover:text-parchment-900 px-2 py-1">Cancel</button>
                    <button onClick={handleUnlock} className="bg-parchment-800 text-white text-xs px-3 py-1 rounded font-bold uppercase">Unlock</button>
                </div>
            </div>
        );
    }

    if (isEditing) {
        return (
            <div className="bg-white p-4 rounded border-2 border-yellow-600 shadow-md mb-4 animate-in zoom-in-95">
                <div className="mb-2">
                    {isFixedLabel ? (
                        <h4 className="text-sm font-bold text-yellow-800 uppercase tracking-wider mb-2 bg-yellow-50 p-1 inline-block rounded">{editLabel}</h4>
                    ) : (
                        <input 
                            type="text"
                            value={editLabel}
                            onChange={(e) => setEditLabel(e.target.value)}
                            className="w-full p-2 border-b border-yellow-300 font-bold text-yellow-900 outline-none placeholder-yellow-400 bg-white text-sm mb-2"
                            placeholder="Section Title"
                        />
                    )}
                </div>
                
                {warningMessage && (
                    <div className="mb-2 p-2 bg-red-50 border border-red-200 text-red-800 text-xs font-serif italic">
                        {warningMessage}
                    </div>
                )}

                <textarea 
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="w-full p-2 border border-parchment-300 rounded font-serif text-parchment-900 outline-none focus:border-yellow-600 h-32 resize-y text-base bg-white"
                    placeholder={placeholder || "Write content here..."}
                />
                
                <div className="flex justify-end gap-2 mt-3">
                     <button onClick={() => setIsEditing(false)} className="text-parchment-600 hover:text-red-600 p-1"><X size={18} /></button>
                     <button onClick={handleSave} className="flex items-center gap-1 bg-yellow-700 hover:bg-yellow-800 text-white px-3 py-1 rounded text-xs font-bold uppercase"><Save size={14}/> Save</button>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white p-5 rounded border border-parchment-300 shadow-sm mb-4 group hover:border-parchment-400 transition-colors relative min-h-[100px]">
            <button 
                onClick={() => setShowPassword(true)}
                className="absolute top-2 right-2 text-parchment-300 hover:text-yellow-700 opacity-0 group-hover:opacity-100 transition-opacity"
                title="Edit Restricted Section"
            >
                <Edit3 size={16} />
            </button>

            <h4 className={`text-xs font-bold uppercase tracking-widest mb-3 border-b border-parchment-100 pb-1 ${!label && !isFixedLabel ? 'text-parchment-300 italic' : 'text-parchment-500'}`}>
                {label || (isFixedLabel ? '' : '(Untitled Section)')}
            </h4>
            
            {warningMessage && (
                <p className="text-[10px] text-red-400 italic mb-2 font-serif opacity-70">
                    *Requires strict adherence to world laws.
                </p>
            )}

            <div className="font-serif text-parchment-800 whitespace-pre-wrap leading-relaxed">
                {content || <span className="text-parchment-300 italic opacity-50">Empty...</span>}
            </div>
        </div>
    );
};

export default AdminSection;
