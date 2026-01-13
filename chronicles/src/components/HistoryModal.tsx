
import React, { useState } from 'react';
import { Revision } from '../types';
import { X, Clock, User as UserIcon, FileText, ChevronDown, ChevronRight } from 'lucide-react';

interface HistoryModalProps {
  revisions: Revision[];
  onClose: () => void;
  title: string;
}

const HistoryModal: React.FC<HistoryModalProps> = ({ revisions, onClose, title }) => {
  // Sort revisions by timestamp desc (newest first)
  const sorted = [...revisions].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
      setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="bg-parchment-100 w-full max-w-3xl rounded-sm shadow-2xl border-2 border-parchment-400 flex flex-col max-h-[85vh]">
        
        <div className="flex justify-between items-center p-4 border-b border-parchment-300 bg-parchment-200">
            <h3 className="font-display font-bold text-xl text-parchment-900 flex items-center gap-2">
                <Clock size={20} /> Archive History
            </h3>
            <button onClick={onClose} className="text-parchment-600 hover:text-red-600">
                <X size={24} />
            </button>
        </div>

        <div className="p-4 bg-white/50 border-b border-parchment-200">
            <p className="text-sm text-parchment-700 italic">Historical versions for: <strong>{title}</strong></p>
        </div>

        <div className="overflow-y-auto p-4 space-y-3 flex-1 bg-parchment-50">
            {sorted.length === 0 ? (
                <div className="text-center py-12 text-parchment-500 italic border border-dashed border-parchment-300 rounded">
                    <Clock className="mx-auto mb-2 opacity-50" />
                    No earlier versions found. The ink is fresh.
                </div>
            ) : (
                sorted.map((rev, index) => (
                    <div key={rev.id} className="bg-white border border-parchment-300 rounded shadow-sm overflow-hidden">
                        <div 
                            className="flex justify-between items-center p-3 cursor-pointer hover:bg-parchment-100 transition-colors"
                            onClick={() => toggleExpand(rev.id)}
                        >
                            <div className="flex items-center gap-3">
                                <div className={`text-parchment-500 transition-transform ${expandedId === rev.id ? 'rotate-90' : ''}`}>
                                    <ChevronRight size={16} />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2 text-sm font-bold text-parchment-900">
                                        <UserIcon size={14} className="text-parchment-500" />
                                        {rev.authorName}
                                    </div>
                                    <div className="text-xs text-parchment-500 font-mono mt-0.5">
                                        {new Date(rev.timestamp).toLocaleString()} 
                                        {index === 0 && <span className="ml-2 bg-green-100 text-green-800 px-1 rounded text-[10px] uppercase font-bold">Latest</span>}
                                    </div>
                                </div>
                            </div>
                            <div className="text-xs text-parchment-400 font-bold uppercase tracking-wider">
                                View Snapshot
                            </div>
                        </div>
                        
                        {/* Expanded Content Snapshot */}
                        {expandedId === rev.id && (
                            <div className="p-4 border-t border-parchment-200 bg-parchment-50/50">
                                <h5 className="text-[10px] font-bold text-parchment-500 uppercase mb-2 flex items-center gap-1">
                                    <FileText size={12} /> Content at this time:
                                </h5>
                                <div className="p-3 bg-white border border-parchment-200 rounded text-sm font-serif text-parchment-800 leading-relaxed whitespace-pre-wrap h-64 overflow-y-auto shadow-inner">
                                    {rev.contentSnapshot || "No content data available for this revision."}
                                </div>
                            </div>
                        )}
                    </div>
                ))
            )}
        </div>

        <div className="p-4 bg-parchment-200 border-t border-parchment-300 text-center">
             <button onClick={onClose} className="px-6 py-2 bg-parchment-300 hover:bg-parchment-400 text-parchment-900 rounded font-bold uppercase text-xs tracking-widest shadow-sm">
                 Close Records
             </button>
        </div>
      </div>
    </div>
  );
};

export default HistoryModal;
