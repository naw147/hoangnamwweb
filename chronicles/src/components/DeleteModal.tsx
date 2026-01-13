
import React, { useState } from 'react';
import { AlertTriangle, Trash2, X, Lock } from 'lucide-react';

interface DeleteModalProps {
  type: 'article' | 'topic';
  title: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const DeleteModal: React.FC<DeleteModalProps> = ({ type, title, onConfirm, onCancel }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleConfirm = () => {
    if (type === 'topic') {
      if (password === '14072006') {
        onConfirm();
      } else {
        setError('Incorrect password. The archives remain sealed.');
      }
    } else {
      onConfirm();
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-parchment-100 w-full max-w-md rounded-sm shadow-2xl border-2 border-red-800 relative overflow-hidden">
        {/* Header */}
        <div className="bg-red-900 text-parchment-100 p-4 flex items-center gap-3">
          <AlertTriangle size={24} className="text-yellow-500" />
          <h3 className="font-display font-bold text-lg uppercase tracking-wider">
            {type === 'topic' ? 'Burn Entire Chronicle' : 'Burn Scroll'}
          </h3>
          <button onClick={onCancel} className="ml-auto text-parchment-300 hover:text-white">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          <p className="text-parchment-900 font-serif text-lg mb-2">
            Are you sure you want to delete <span className="font-bold text-red-900">"{title}"</span>?
          </p>
          <p className="text-sm text-red-700 italic border-l-2 border-red-400 pl-3 py-1 mb-6 bg-red-50">
            {type === 'topic' 
              ? "This action is irreversible. All recorded history, scrolls, and debates within this subject will be lost to the void forever."
              : "This scroll will be incinerated and removed from the archives permanently. This cannot be undone."}
          </p>

          {type === 'topic' && (
            <div className="mb-6">
              <label className="block text-xs font-bold text-parchment-800 uppercase tracking-wider mb-2 flex items-center gap-1">
                <Lock size={12} /> Master Scribe Password
              </label>
              <input
                autoFocus
                type="password"
                placeholder="Enter password to confirm..."
                className="w-full p-2 border border-parchment-400 bg-white rounded focus:border-red-600 outline-none text-parchment-900"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                onKeyDown={(e) => e.key === 'Enter' && handleConfirm()}
              />
              {error && <p className="text-xs text-red-600 mt-1 font-bold">{error}</p>}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2 border-t border-parchment-300">
            <button 
              onClick={onCancel}
              className="px-4 py-2 text-parchment-800 hover:bg-parchment-200 rounded font-bold text-sm uppercase tracking-wider"
            >
              Cancel
            </button>
            <button 
              onClick={handleConfirm}
              className="flex items-center gap-2 px-4 py-2 bg-red-800 hover:bg-red-900 text-white rounded shadow-lg font-bold text-sm uppercase tracking-wider transition-colors"
            >
              <Trash2 size={16} />
              {type === 'topic' ? 'Burn Forever' : 'Confirm Deletion'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeleteModal;
