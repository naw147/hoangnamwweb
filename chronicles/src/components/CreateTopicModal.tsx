
import React, { useState, useEffect } from 'react';
import { Category } from '../types';
import { X, Scroll, Feather } from 'lucide-react';

interface CreateTopicModalProps {
  onClose: () => void;
  onCreate: (title: string, category: Category, description: string) => void;
  initialData?: { title: string; category: Category; description: string };
}

const CreateTopicModal: React.FC<CreateTopicModalProps> = ({ onClose, onCreate, initialData }) => {
  const [title, setTitle] = useState(initialData?.title || '');
  const [category, setCategory] = useState<Category>(initialData?.category || 'History');
  const [description, setDescription] = useState(initialData?.description || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    onCreate(title, category, description);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-parchment-100 w-full max-w-2xl rounded-sm shadow-2xl border-2 border-parchment-400 relative animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh]">
        
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-parchment-600 hover:text-red-600 transition-colors"
        >
          <X size={24} />
        </button>

        <div className="p-8 border-b border-parchment-300">
          <div className="flex items-center gap-3 text-yellow-800">
            <Feather size={28} />
            <h2 className="text-3xl font-display font-bold">{initialData ? 'Edit Archive Entry' : 'New Archive Entry'}</h2>
          </div>
        </div>

        <div className="p-8 overflow-y-auto">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-xs font-bold text-parchment-700 uppercase tracking-wider mb-2">Subject Title</label>
              <input
                autoFocus
                type="text"
                placeholder="e.g. The Lost City of Aethelgard"
                className="w-full p-3 bg-white border border-parchment-300 rounded focus:border-yellow-600 outline-none font-serif text-xl text-gray-900"
                value={title}
                onChange={e => setTitle(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-parchment-700 uppercase tracking-wider mb-2">Category Classification</label>
              <div className="grid grid-cols-2 gap-2">
                {['History', 'Nature', 'Character', 'Culture'].map((cat) => (
                  <button
                    type="button"
                    key={cat}
                    onClick={() => setCategory(cat as Category)}
                    className={`p-2 text-sm font-bold border rounded transition-all ${
                      category === cat 
                        ? 'bg-yellow-700 text-white border-yellow-800 shadow-inner' 
                        : 'bg-parchment-50 text-parchment-800 border-parchment-300 hover:bg-parchment-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 flex flex-col">
              <label className="block text-xs font-bold text-parchment-700 uppercase tracking-wider mb-2">Brief Summary (Infobox)</label>
              <textarea
                placeholder="A comprehensive description of this subject..."
                className="w-full p-4 bg-white border border-parchment-300 rounded focus:border-yellow-600 outline-none font-serif text-lg h-64 resize-none text-gray-900 leading-relaxed"
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </div>

            <div className="flex justify-end pt-4">
              <button
                type="submit"
                disabled={!title || !description}
                className="flex items-center gap-2 bg-yellow-700 text-white px-6 py-3 rounded shadow hover:bg-yellow-800 disabled:opacity-50 disabled:cursor-not-allowed font-bold uppercase tracking-wider text-sm"
              >
                <Scroll size={18} />
                {initialData ? 'Update Archive' : 'Create & Begin Writing'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateTopicModal;
