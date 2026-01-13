
import React, { useState } from 'react';
import { Article, getScore, Topic, VariableBlock, CitationBlock, FootnoteBlock, Comment } from '../types';
import { ThumbsUp, MessageSquare, BookOpen, Lock, List, User, FileText, Edit, ArrowLeft, History, Trash2 } from 'lucide-react';
import HistoryModal from './HistoryModal';

interface ArticleViewProps {
  article: Article;
  topic: Topic;
  isCanon: boolean;
  userVoteId?: string;
  currentUser: any;
  canGoBack: boolean; // Prop to check if history stack has items
  onBack: () => void; // Prop to handle back navigation
  onVote: (articleId: string) => void;
  onUpdateVariable: (articleId: string, varId: string, newValue: number) => void;
  onFork: (topicId: string) => void;
  onViewVariants: () => void;
  onDelete: (articleId: string) => void;
  onEdit: (article: Article) => void;
  onTagClick: (tag: string) => void;
  onCitationClick: (articleId: string) => void;
  onAddComment: (articleId: string, content: string) => void;
}

const ArticleView: React.FC<ArticleViewProps> = ({ 
  article, 
  topic, 
  isCanon, 
  userVoteId,
  currentUser,
  canGoBack,
  onBack,
  onVote, 
  onUpdateVariable,
  onDelete,
  onEdit,
  onTagClick,
  onCitationClick,
  onAddComment
}) => {
  const [activeTab, setActiveTab] = useState<'read' | 'discuss'>('read');
  const [editingVar, setEditingVar] = useState<string | null>(null);
  const [tempValue, setTempValue] = useState<string>('');
  const [commentInput, setCommentInput] = useState('');
  const [showHistory, setShowHistory] = useState(false);

  const handleVarClick = (block: VariableBlock) => {
    setEditingVar(block.var_id);
    setTempValue(block.value.toString());
  };

  const saveVariable = (varId: string) => {
    const val = parseFloat(tempValue);
    if (!isNaN(val)) {
      onUpdateVariable(article.id, varId, val);
    }
    setEditingVar(null);
  };

  const submitComment = (e: React.FormEvent) => {
      e.preventDefault();
      if (!commentInput.trim()) return;
      onAddComment(article.id, commentInput);
      setCommentInput('');
  };

  const isUpvoted = userVoteId === article.id;

  // Extract FOOTNOTES (Not Citations/Links) for the footer
  const footnotes = article.content.filter(b => b.type === 'footnote') as FootnoteBlock[];
  
  return (
    <div className={`relative shadow-xl mb-8 transition-all duration-500 rounded-sm overflow-hidden flex flex-col md:flex-row bg-parchment-50 border border-parchment-300 w-full`}>
      
      {showHistory && (
          <HistoryModal 
            revisions={article.history || []} 
            onClose={() => setShowHistory(false)} 
            title={article.title}
          />
      )}

      {/* LEFT SIDEBAR (Wiki Style) */}
      <div className="hidden md:block w-64 bg-parchment-100 border-r border-parchment-300 p-6 shrink-0">
          <div className="sticky top-6">
              {canGoBack && (
                  <button onClick={onBack} className="mb-4 text-xs font-bold uppercase tracking-wider text-parchment-600 hover:text-yellow-800 flex items-center gap-1 transition-colors">
                      <ArrowLeft size={12} /> Return
                  </button>
              )}

              <div className="mb-6">
                  <div className="w-24 h-24 bg-parchment-200 border border-parchment-300 flex items-center justify-center mb-3">
                      <FeatherIcon size={32} className="text-parchment-400" />
                  </div>
                  <h3 className="font-display font-bold text-lg leading-tight text-parchment-900 break-words">{article.title}</h3>
                  <div className="mt-2 text-xs font-sans text-parchment-600">
                      ID: <span className="font-bold select-all">{article.id}</span>
                  </div>
              </div>
              
              <div className="border-t border-parchment-300 pt-4">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-parchment-500 mb-2 flex items-center gap-1"><List size={12}/> Contents</h4>
                  <ul className="text-sm space-y-2 text-parchment-800 font-serif">
                      <li><a href="#preface" className="hover:underline hover:text-yellow-800">1. Context (POV)</a></li>
                      <li><a href="#main-content" className="hover:underline hover:text-yellow-800">2. Chronicle Body</a></li>
                      {footnotes.length > 0 && (
                          <li><a href="#linked-records" className="hover:underline hover:text-yellow-800">3. References & Notes</a></li>
                      )}
                      {article.references && (
                          <li><a href="#references" className="hover:underline hover:text-yellow-800">4. Further Reading</a></li>
                      )}
                  </ul>
              </div>
          </div>
      </div>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Wiki Tabs */}
        <div className="flex border-b border-parchment-300 bg-parchment-100 overflow-x-auto">
            <button 
            onClick={() => setActiveTab('read')}
            className={`px-6 py-3 font-display font-bold text-sm uppercase tracking-wider flex items-center gap-2 shrink-0 ${activeTab === 'read' ? 'bg-parchment-50 text-yellow-900 border-r border-parchment-300 shadow-[0_2px_0_white]' : 'text-parchment-600 hover:text-parchment-900'}`}
            >
            <BookOpen size={16} /> Chronicle
            </button>
            <button 
            onClick={() => setActiveTab('discuss')}
            className={`px-6 py-3 font-display font-bold text-sm uppercase tracking-wider flex items-center gap-2 shrink-0 ${activeTab === 'discuss' ? 'bg-parchment-50 text-yellow-900 border-x border-parchment-300 shadow-[0_2px_0_white]' : 'text-parchment-600 hover:text-parchment-900'}`}
            >
            <MessageSquare size={16} /> Discussion ({article.comments.length})
            </button>
            
            {/* Canon Badge */}
            {isCanon && (
                <div className="ml-auto flex items-center px-4 bg-yellow-600/10 border-l border-parchment-300 shrink-0">
                    <span className="text-yellow-800 text-[10px] font-display tracking-widest uppercase font-bold flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-yellow-600 animate-pulse"></div>
                    Canon Truth
                    </span>
                </div>
            )}
        </div>

        <div className="p-8 md:p-12 min-h-[600px]">
            {activeTab === 'read' ? (
            <>
                {/* Header */}
                <header className="mb-8 border-b border-parchment-400 pb-4">
                <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                    <div className="flex-1 min-w-0">
                        <h1 className="text-4xl font-display font-bold text-parchment-900 mb-2 break-words leading-tight">{article.title}</h1>
                        <div className="text-parchment-700 text-sm font-sans flex flex-wrap items-center gap-2">
                            <span>Recorded by <span className="font-bold text-parchment-900">{article.narratorIdentity}</span></span>
                            <span>•</span>
                            <span>{new Date(article.createdAt).toLocaleDateString()}</span>
                            {/* History Button */}
                            {(article.history?.length > 0) && (
                                <button 
                                    onClick={() => setShowHistory(true)}
                                    className="ml-2 flex items-center gap-1 text-blue-700 hover:underline bg-blue-50 px-2 py-0.5 rounded text-xs font-bold"
                                >
                                    <History size={10} /> History
                                </button>
                            )}
                        </div>
                    </div>
                    
                    {/* Action Buttons - Ensure visibility */}
                    <div className="flex flex-row md:flex-col items-end gap-2 shrink-0">
                        <div className="flex items-center gap-1 bg-parchment-100 px-3 py-1 rounded-full border border-parchment-200">
                            <button 
                                onClick={() => {
                                if (currentUser) onVote(article.id);
                                else alert("You must be logged in to support a truth.");
                                }}
                                className={`transition-colors p-1 flex items-center gap-2 ${isUpvoted ? 'text-green-700 font-bold' : 'text-parchment-600 hover:text-green-700'}`}
                                title={currentUser ? "Support this truth" : "Login to support"}
                            >
                            <ThumbsUp size={16} fill={isUpvoted ? "currentColor" : "none"} />
                            <span className={`font-bold font-display ${getScore(article) < 0 ? 'text-red-600' : 'text-parchment-900'}`}>
                                {getScore(article)}
                            </span>
                            </button>
                        </div>
                        
                        {/* Edit/Delete Buttons - Only show if author */}
                        {currentUser && currentUser.id === article.authorId && (
                            <div className="flex gap-2">
                                <button 
                                type="button"
                                onClick={() => onEdit(article)}
                                className="text-parchment-500 hover:text-yellow-700 transition-colors p-2 hover:bg-yellow-50 rounded-full z-10 cursor-pointer border border-transparent hover:border-yellow-200"
                                title="Rewrite Scroll"
                                >
                                <Edit size={16} />
                                </button>
                                <button 
                                type="button"
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    onDelete(article.id);
                                }}
                                className="text-parchment-500 hover:text-red-600 transition-colors p-2 hover:bg-red-50 rounded-full z-10 cursor-pointer border border-transparent hover:border-red-200"
                                title="Burn this scroll (Delete)"
                                >
                                <Trash2 size={16} />
                                </button>
                            </div>
                        )}
                    </div>
                </div>
                </header>

                {/* Preface / POV Context */}
                {article.preface && (
                    <div id="preface" className="mb-8 p-6 bg-parchment-100/50 border-l-4 border-parchment-400 italic text-parchment-800 font-serif rounded-r overflow-hidden">
                        <h4 className="not-italic text-xs font-bold uppercase text-parchment-500 mb-2">Context / Perspective</h4>
                        <div className="break-words" dangerouslySetInnerHTML={{ __html: article.preface }} />
                    </div>
                )}

                {/* Main Content - Force break-words to prevent overflow */}
                <div id="main-content" className="prose prose-lg prose-stone max-w-none font-serif leading-loose text-parchment-900 text-justify break-words overflow-wrap-anywhere">
                <p style={{ whiteSpace: 'pre-wrap' }}>
                    {article.content.map((block, index) => {
                    if (block.type === 'text') {
                        return <span key={index} dangerouslySetInnerHTML={{ __html: block.value }}></span>;
                    }
                    
                    if (block.type === 'image') {
                        return (
                        <span key={index} className="block my-8 flex flex-col items-center">
                            <img 
                            src={block.url} 
                            alt={block.caption} 
                            className="max-h-96 rounded shadow-md border-4 border-parchment-300 max-w-full" 
                            />
                            {block.caption && (
                             <span className="block mt-2 text-center w-full text-sm italic text-parchment-600">
                               {block.caption}
                             </span>
                            )}
                        </span>
                        );
                    }

                    // WIKI LINK (#text#) - Blue, Clickable
                    if (block.type === 'citation') {
                        return (
                        <button
                            key={index}
                            onClick={() => {
                                if(block.refId) onCitationClick(block.refId.trim());
                            }}
                            className="mx-1 inline-block font-bold text-blue-800 border-b border-dashed border-blue-300 hover:text-blue-600 hover:border-blue-600 transition-colors cursor-pointer rounded px-1 hover:bg-blue-50"
                            title={block.label || (block.refId ? `Go to ID: ${block.refId}` : 'No Label')}
                        >
                            {block.refTitle || 'Link'}
                        </button>
                        );
                    }

                    // FOOTNOTE / MANUAL CITATION (/text/) - Black text, Numbered
                    if (block.type === 'footnote') {
                        const noteIndex = footnotes.findIndex(f => f === block) + 1;
                        return (
                            <span key={index} className="mx-0.5 inline-block text-parchment-900">
                                {block.content}
                                <sup className="font-bold text-xs ml-0.5 text-parchment-600 select-none">[{noteIndex}]</sup>
                            </span>
                        );
                    }

                    if (block.type === 'variable') {
                        const isEditing = editingVar === block.var_id;
                        
                        if (isEditing) {
                        return (
                            <span key={index} className="inline-flex items-center gap-1 bg-white border border-blue-300 rounded px-1 align-baseline mx-1">
                            <input
                                autoFocus
                                type="number"
                                value={tempValue}
                                onChange={(e) => setTempValue(e.target.value)}
                                onBlur={() => saveVariable(block.var_id)}
                                onKeyDown={(e) => e.key === 'Enter' && saveVariable(block.var_id)}
                                className="w-20 bg-transparent outline-none text-blue-900 font-bold"
                            />
                            </span>
                        );
                        }

                        return (
                        <span key={index} className="relative group inline-block">
                            <button
                            onClick={() => handleVarClick(block)}
                            className="mx-1 font-bold text-blue-800 border-b-2 border-dashed border-blue-300 hover:bg-blue-50 hover:border-blue-600 transition-all px-1 cursor-pointer rounded"
                            >
                            {block.value}
                            </button>
                            {/* Tooltip */}
                            <span className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block w-max bg-parchment-800 text-parchment-50 text-xs px-2 py-1 rounded shadow-lg z-10 pointer-events-none font-sans">
                            {block.label} (Click to Edit)
                            </span>
                        </span>
                        );
                    }
                    return null;
                    })}
                </p>
                </div>

                {/* Footnotes Section (From /text/) */}
                {footnotes.length > 0 && (
                <div id="linked-records" className="mt-16 pt-6 border-t border-parchment-400">
                    <h4 className="text-lg font-display font-bold text-parchment-900 mb-4 flex items-center gap-2"><FileText size={18}/> References & Notes</h4>
                    <ol className="list-decimal list-inside space-y-2 text-sm text-parchment-800 font-serif">
                    {footnotes.map((note, idx) => (
                        <li key={idx} className="pl-2 mb-2 break-words">
                            <span className="font-bold">{note.content}</span>
                            {note.label && <span className="block ml-0 text-parchment-700 italic whitespace-pre-wrap">{note.label}</span>}
                            {note.refId && (
                                <button 
                                onClick={() => onCitationClick(note.refId!.trim())}
                                className="mt-1 text-blue-800 hover:underline inline-flex items-center gap-1 font-bold font-sans text-xs bg-parchment-100 px-2 py-0.5 rounded"
                                >
                                 ID: {note.refId}
                                </button>
                            )}
                        </li>
                    ))}
                    </ol>
                </div>
                )}

                {/* Manual References Footer */}
                {article.references && (
                     <div id="references" className="mt-8 pt-6 border-t border-parchment-400">
                        <h4 className="text-lg font-display font-bold text-parchment-900 mb-4">Further Reading</h4>
                        <div className="prose prose-sm font-serif text-parchment-800 whitespace-pre-wrap break-words">
                            {article.references}
                        </div>
                     </div>
                )}

                {/* Footer */}
                <footer className="mt-12 pt-6 border-t border-parchment-300 flex flex-col md:flex-row justify-between items-center text-sm text-parchment-600 font-sans gap-4">
                <div className="flex gap-3 flex-wrap items-center">
                    {/* Primary Category Tag */}
                    <span className="bg-parchment-800 text-parchment-50 px-3 py-1 rounded font-display text-xs font-bold uppercase tracking-wider">
                    {topic.category}
                    </span>
                    
                    <span className="text-parchment-400">|</span>

                    {/* User Hashtags */}
                    {article.tags.map(tag => (
                    <button 
                        key={tag} 
                        onClick={() => onTagClick(tag)}
                        className="text-parchment-700 hover:text-yellow-800 hover:underline transition-colors font-serif italic text-base"
                    >
                        #{tag.replace(/^#/, '')}
                    </button>
                    ))}
                </div>
                </footer>
            </>
            ) : (
            /* Discussion / Talk Page */
            <div className="animate-in fade-in">
                <h3 className="text-xl font-display font-bold text-parchment-900 mb-6 flex items-center gap-2"><MessageSquare /> Council of Scribes</h3>
                
                {/* Comment List */}
                <div className="space-y-6 mb-8">
                    {article.comments.length === 0 ? (
                        <p className="text-parchment-500 italic text-center py-8">No records of debate found.</p>
                    ) : (
                        article.comments.map(comment => (
                            <div key={comment.id} className="bg-white border border-parchment-200 p-4 rounded-sm shadow-sm">
                                <div className="flex justify-between items-start mb-2">
                                    <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-full bg-parchment-300 flex items-center justify-center text-xs font-bold text-parchment-800">
                                            {comment.authorName.charAt(0)}
                                        </div>
                                        <span className="font-bold text-sm text-parchment-900">{comment.authorName}</span>
                                    </div>
                                    <span className="text-xs text-parchment-500">{new Date(comment.createdAt).toLocaleDateString()}</span>
                                </div>
                                <p className="text-parchment-800 text-sm break-words">{comment.content}</p>
                            </div>
                        ))
                    )}
                </div>

                {/* Comment Form */}
                {currentUser ? (
                    <form onSubmit={submitComment} className="bg-parchment-200 p-4 rounded border border-parchment-300">
                         <label className="block text-xs font-bold text-parchment-700 mb-2 uppercase">Add your voice to the council</label>
                         <textarea 
                            value={commentInput}
                            onChange={e => setCommentInput(e.target.value)}
                            className="w-full p-3 rounded border border-parchment-300 focus:border-yellow-600 outline-none text-sm mb-2"
                            placeholder="Write your argument..."
                            rows={3}
                         />
                         <div className="flex justify-end">
                             <button type="submit" disabled={!commentInput.trim()} className="bg-yellow-700 text-white px-4 py-2 rounded text-xs font-bold uppercase tracking-wider hover:bg-yellow-800 disabled:opacity-50">
                                 Scribe Comment
                             </button>
                         </div>
                    </form>
                ) : (
                    <div className="bg-parchment-200 p-4 rounded text-center text-sm text-parchment-700 italic">
                        <Lock size={16} className="inline mr-2"/>
                        You must identify yourself (Login) to participate.
                    </div>
                )}
            </div>
            )}
        </div>
      </div>
    </div>
  );
};

// Simple feather icon for sidebar
const FeatherIcon = ({size, className}: {size: number, className?: string}) => (
    <svg 
        xmlns="http://www.w3.org/2000/svg" 
        width={size} 
        height={size} 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth="1.5" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
        className={className}
    >
        <path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"></path>
        <line x1="16" y1="8" x2="2" y2="22"></line>
        <line x1="17.5" y1="15" x2="9" y2="15"></line>
    </svg>
);

export default ArticleView;
