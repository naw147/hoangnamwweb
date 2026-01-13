
import React, { useState, useMemo, useEffect } from 'react';
import { Article, Topic, ContentBlock, getScore, Category, User, GlobalContent, LibraryItem } from './types';
import { storage } from './services/storage'; 
import ArticleView from './components/ArticleView';
import Editor from './components/Editor';
import CreateTopicModal from './components/CreateTopicModal';
import DeleteModal from './components/DeleteModal';
import AdminSection from './components/AdminSection';
import LibraryView from './components/LibraryView';
import { BookOpen, Search, Feather, PlusCircle, Trash2, LogIn, LogOut, Mail, User as UserIcon, X, ArrowLeft, Skull, Info, Compass, Menu, ChevronLeft, ChevronRight, ThumbsUp, Edit, Book } from 'lucide-react';

type ViewState = 'home' | 'topic_detail' | 'reading_article' | 'editor' | 'tag_search' | 'information' | 'introduction' | 'library';

// Helper for ID Generation
const generateTopicId = (category: Category) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let prefix = 'X';
  switch (category) {
    case 'History': prefix = 'H'; break;
    case 'Nature': prefix = 'N'; break;
    case 'Character': prefix = 'K'; break;
    case 'Culture': prefix = 'C'; break;
  }
  let randomSuffix = '';
  // Generate 4-character ID (Prefix + 3 random chars)
  for (let i = 0; i < 3; i++) {
    randomSuffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}${randomSuffix}`;
};

// SEQUENTIAL ARTICLE ID LOGIC
const generateNextArticleId = (topicId: string, allArticles: Article[]) => {
  const currentIds = allArticles
    .filter(a => a.topicId === topicId)
    .map(a => {
      const suffix = a.id.replace(topicId, '');
      return parseInt(suffix, 10);
    })
    .filter(n => !isNaN(n));

  const maxId = currentIds.length > 0 ? Math.max(...currentIds) : 0;
  let nextNum = 1;

  if (maxId < 9999) {
    nextNum = maxId + 1;
  } else {
    for (let i = 1; i <= 9999; i++) {
      if (!currentIds.includes(i)) {
        nextNum = i;
        break;
      }
    }
  }

  return `${topicId}${nextNum.toString().padStart(4, '0')}`;
};

function App() {
  // State 
  const [topics, setTopics] = useState<Topic[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [globalContent, setGlobalContent] = useState<GlobalContent | null>(null);
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>([]);
  const [userTopicVotes, setUserTopicVotes] = useState<Record<string, string>>({}); 
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  
  // Auth State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  
  // Login Inputs
  const [loginName, setLoginName] = useState('');
  const [loginEmail, setLoginEmail] = useState('');

  // Navigation State
  const [view, setView] = useState<ViewState>('home');
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  
  // New: Lifted Library State to preserve modal on Back navigation
  const [selectedLibraryId, setSelectedLibraryId] = useState<string | null>(null);

  const [activeCategory, setActiveCategory] = useState<Category | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTag, setActiveTag] = useState<string>('');
  
  // Navigation History Stack (now includes scrollY and libraryId)
  const [navHistory, setNavHistory] = useState<{
      view: ViewState, 
      topicId: string | null, 
      articleId: string | null,
      libraryId: string | null,
      scrollY: number 
  }[]>([]);

  // Modal State
  const [isCreatingTopic, setIsCreatingTopic] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null); // For Topic Edit Modal
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'article' | 'topic', id: string, title: string } | null>(null);
  
  // Editor State
  const [editorTopicId, setEditorTopicId] = useState<string | null>(null);
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);

  // --- REAL-TIME DATA SUBSCRIPTION ---
  useEffect(() => {
    const unsubscribeTopics = storage.subscribeTopics((data) => setTopics(data));
    const unsubscribeArticles = storage.subscribeArticles((data) => setArticles(data));
    const unsubscribeGlobal = storage.subscribeGlobal((data) => setGlobalContent(data));
    const unsubscribeLibrary = storage.subscribeLibrary((data) => setLibraryItems(data));
    
    // Restore local session
    const savedUserStr = localStorage.getItem('tlc_current_user');
    if (savedUserStr) {
        setCurrentUser(JSON.parse(savedUserStr));
    }
    
    // Restore votes tracking
    const savedVotes = localStorage.getItem('tlc_local_votes');
    if (savedVotes) {
        setUserTopicVotes(JSON.parse(savedVotes));
    }

    return () => {
        unsubscribeTopics();
        unsubscribeArticles();
        unsubscribeGlobal();
        unsubscribeLibrary();
    };
  }, []);

  // Auth Functions
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginName.trim() || !loginEmail.trim()) return;

    try {
        const existingUser = await storage.getUserByEmail(loginEmail);
        
        if (existingUser) {
            if (existingUser.name !== loginName) {
                alert(`Error: This email address is permanently bound to the pen name "${existingUser.name}".`);
                return;
            }
            setCurrentUser(existingUser);
            localStorage.setItem('tlc_current_user', JSON.stringify(existingUser));
        } else {
            // Register new
            const newUser: User = {
                id: 'user_' + Math.random().toString(36).substr(2, 9),
                name: loginName,
                email: loginEmail,
                avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(loginName)}&background=89653f&color=fff`
            };
            await storage.saveUser(newUser);
            setCurrentUser(newUser);
            localStorage.setItem('tlc_current_user', JSON.stringify(newUser));
        }

        setIsLoggingIn(false);
        setLoginName('');
        setLoginEmail('');
    } catch (err) {
        console.error("Login Error:", err);
        alert("Could not connect to the archives. Check internet or API keys.");
    }
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('tlc_current_user');
  };

  // SEARCH LOGIC
  const { matchedTopics, matchedArticles } = useMemo(() => {
    if (!searchQuery.trim()) {
        // Normal filtering for topics
        let filtered = topics;
        if (activeCategory !== 'All') {
            filtered = filtered.filter(t => t.category === activeCategory);
        }
        return { matchedTopics: filtered, matchedArticles: [] };
    }

    const lowerQuery = searchQuery.toLowerCase().trim();
    const cleanTag = lowerQuery.replace('#', '');
    
    // Find Topics
    const matchingTopics = topics.filter(t => 
        t.title.toLowerCase().includes(lowerQuery) || 
        t.description.toLowerCase().includes(lowerQuery) ||
        t.id.toLowerCase().includes(lowerQuery)
    );

    // Find Articles (Posts)
    const matchingArticles = articles.filter(a => 
        a.title.toLowerCase().includes(lowerQuery) ||
        a.id.toLowerCase().includes(lowerQuery) ||
        a.tags.some(tag => tag.toLowerCase().includes(cleanTag)) ||
        a.narratorIdentity.toLowerCase().includes(lowerQuery)
    );

    return { matchedTopics: matchingTopics, matchedArticles: matchingArticles };
  }, [topics, articles, activeCategory, searchQuery]);

  const tagArticles = useMemo(() => {
    if (!activeTag) return [];
    const cleanTag = activeTag.replace(/^#/, '').toLowerCase();
    return articles.filter(a => a.tags.some(t => t.toLowerCase().includes(cleanTag)));
  }, [articles, activeTag]);

  const currentTopic = topics.find(t => t.id === selectedTopicId);
  const currentArticle = articles.find(a => a.id === selectedArticleId);
  
  const topicArticles = useMemo(() => {
    if (!selectedTopicId) return [];
    return articles
      .filter(a => a.topicId === selectedTopicId)
      .sort((a, b) => getScore(b) - getScore(a)); 
  }, [articles, selectedTopicId]);

  // CANON LOGIC
  const canonArticleId = useMemo(() => {
      if (topicArticles.length === 0) return null;
      if (topicArticles.length === 1) return topicArticles[0].id;
      
      const topScore = getScore(topicArticles[0]);
      const secondScore = getScore(topicArticles[1]);

      if (topScore === secondScore) return null; // Tie
      return topicArticles[0].id;
  }, [topicArticles]);

  // Actions
  const handleVote = async (articleId: string) => {
    if (!currentUser) return;
    const article = articles.find(a => a.id === articleId);
    if (!article) return;
    const topicId = article.topicId;

    const previousVoteId = userTopicVotes[topicId];
    let newVotes = { ...userTopicVotes };
    
    if (previousVoteId === articleId) {
        const newScore = Math.max(0, article.upvotes - 1);
        await storage.updateArticleVotes(articleId, newScore);
        delete newVotes[topicId];
    } else {
        if (previousVoteId) {
             const prevArticle = articles.find(a => a.id === previousVoteId);
             if (prevArticle) {
                 await storage.updateArticleVotes(previousVoteId, Math.max(0, prevArticle.upvotes - 1));
             }
        }
        await storage.updateArticleVotes(articleId, article.upvotes + 1);
        newVotes[topicId] = articleId;
    }
    
    setUserTopicVotes(newVotes);
    localStorage.setItem('tlc_local_votes', JSON.stringify(newVotes));
  };

  const handleSkullVote = async (topicId: string) => {
    if (!currentUser) {
        alert("You must identify yourself to call for destruction.");
        return;
    }
    const topic = topics.find(t => t.id === topicId);
    if (!topic) return;

    let newSkullVotes = [...(topic.skullVotes || [])];
    if (newSkullVotes.includes(currentUser.id)) {
        newSkullVotes = newSkullVotes.filter(id => id !== currentUser.id);
    } else {
        newSkullVotes.push(currentUser.id);
    }

    const updatedTopic = { ...topic, skullVotes: newSkullVotes };
    await storage.saveTopic(updatedTopic);
  };

  const updateInfoBlock = (index: number, label: string, content: string) => {
      if (!globalContent) return;
      const newInfo = [...globalContent.info];
      newInfo[index] = { label, content };
      storage.saveGlobalContent({ ...globalContent, info: newInfo });
  };

  const updateIntroSection = (section: 'fundamentals' | 'compass' | 'laws' | 'gameRules', content: string) => {
      if (!globalContent) return;
      const newIntro = { ...globalContent.intro, [section]: content };
      storage.saveGlobalContent({ ...globalContent, intro: newIntro });
  };

  const handleUpdateVariable = async (articleId: string, varId: string, newValue: number) => {
    const article = articles.find(a => a.id === articleId);
    if (!article) return;

    // 1. Create the new content array
    const newContent = article.content.map(block => {
      if (block.type === 'variable' && block.var_id === varId) {
        return { ...block, value: newValue };
      }
      return block;
    });

    // 2. Generate a text snapshot for history
    const contentTextSnapshot = newContent.map(b => {
        if (b.type === 'text') return b.value;
        if (b.type === 'image') return `[Image: ${b.caption}]`;
        if (b.type === 'citation') return `[Link: ${b.refTitle} (${b.refId})]`;
        if (b.type === 'variable') return `[Var: ${b.value}]`;
        if (b.type === 'footnote') return `[Note: ${b.content}]`;
        return '';
    }).join('\n\n');

    // 3. Create a revision entry
    let updatedHistory = article.history || [];
    if (currentUser) {
        updatedHistory = [...updatedHistory, {
            id: Math.random().toString(36).substr(2, 9),
            timestamp: new Date().toISOString(),
            authorName: currentUser.name,
            contentSnapshot: contentTextSnapshot
        }];
    }

    // 4. Update Article with both new content and new history
    // We need a custom update method in storage that handles both or update the article object directly
    const updatedArticle = { ...article, content: newContent, history: updatedHistory };
    await storage.saveArticle(updatedArticle);
  };

  const handlePublish = async (title: string, narrator: string, preface: string, references: string, blocks: ContentBlock[], tags: string[]) => {
    if (!editorTopicId || !currentUser) return;
    
    // Auto-generate Content Snapshot for History
    const contentTextSnapshot = blocks.map(b => {
        if (b.type === 'text') return b.value;
        if (b.type === 'image') return `[Image: ${b.caption}]`;
        if (b.type === 'citation') return `[Link: ${b.refTitle} (${b.refId})]`;
        if (b.type === 'variable') return `[Var: ${b.value}]`;
        if (b.type === 'footnote') return `[Note: ${b.content}]`;
        return '';
    }).join('\n\n');

    // UPDATE EXISTING
    if (editingArticleId) {
        const existing = articles.find(a => a.id === editingArticleId);
        if (existing) {
            const newRevision = {
                id: Math.random().toString(36).substr(2, 9),
                timestamp: new Date().toISOString(),
                authorName: currentUser.name,
                contentSnapshot: contentTextSnapshot
            };

            const updatedArticle: Article = {
                ...existing,
                title,
                narratorIdentity: narrator,
                preface,
                references,
                content: blocks,
                tags,
                history: [...(existing.history || []), newRevision]
            };
            await storage.saveArticle(updatedArticle);
        }
    } 
    // CREATE NEW
    else {
        const newId = generateNextArticleId(editorTopicId, articles);
        
        const newArticle: Article = {
            id: newId,
            topicId: editorTopicId,
            title,
            authorId: currentUser.id,
            narratorIdentity: narrator,
            preface: preface,
            content: blocks,
            references: references,
            tags,
            upvotes: 0,
            createdAt: new Date().toISOString(),
            comments: [],
            history: [] // Initial history empty
        };
        await storage.saveArticle(newArticle);
    }
    
    setSelectedTopicId(editorTopicId);
    setView('topic_detail'); 
    setEditorTopicId(null);
    setEditingArticleId(null);
  };

  // --- DELETE LOGIC ---
  const requestDeleteArticle = (articleId: string) => {
      if (!currentUser) return;
      const article = articles.find(a => a.id === articleId);
      if (!article) return;

      if (article.authorId !== currentUser.id) {
          alert("Permission Denied: You can only burn scrolls that you have written yourself.");
          return;
      }
      setDeleteTarget({ type: 'article', id: articleId, title: article.title });
  };

  const requestDeleteTopic = (topicId: string) => {
      if (!currentUser) return;
      const topic = topics.find(t => t.id === topicId);
      if (!topic) return;
      setDeleteTarget({ type: 'topic', id: topicId, title: topic.title });
  };

  const executeDelete = async () => {
      if (!deleteTarget) return;

      if (deleteTarget.type === 'article') {
          if (view === 'reading_article') {
              setView('topic_detail');
              setSelectedArticleId(null);
          }
          await storage.deleteArticle(deleteTarget.id);
      } else {
          await storage.deleteTopic(deleteTarget.id);
          setSelectedTopicId(null);
          setView('home');
      }
      setDeleteTarget(null);
  };

  const handleCreateTopic = async (title: string, category: Category, description: string) => {
    if (!currentUser) return;
    
    if (editingTopic) {
        const updatedTopic = { ...editingTopic, title, category, description };
        await storage.saveTopic(updatedTopic);
        setEditingTopic(null);
        setIsCreatingTopic(false);
        return;
    }

    let newId = generateTopicId(category);
    while(topics.some(t => t.id === newId)) {
        newId = generateTopicId(category);
    }

    const newTopic: Topic = { 
        id: newId, 
        title, 
        category, 
        description,
        authorId: currentUser.id,
        skullVotes: [] 
    };
    await storage.saveTopic(newTopic);
    
    setIsCreatingTopic(false);
    setEditorTopicId(newTopic.id);
    // CRITICAL FIX: Set selectedTopicId immediately so if user cancels editor, they land on the topic detail
    setSelectedTopicId(newTopic.id);
    setView('editor');
  };

  const startForking = (topicId: string) => {
    if (!currentUser) {
        alert("Please login to write history.");
        return;
    }
    setEditorTopicId(topicId);
    setEditingArticleId(null);
    setView('editor');
  };

  const startEditingArticle = (article: Article) => {
      if (!currentUser || currentUser.id !== article.authorId) return;
      setEditorTopicId(article.topicId);
      setEditingArticleId(article.id);
      setView('editor');
  };

  const handleAddComment = async (articleId: string, content: string) => {
      if (!currentUser) return;
      const article = articles.find(a => a.id === articleId);
      if(!article) return;

      const newComment = {
          id: Math.random().toString(36).substr(2, 9),
          authorId: currentUser.id,
          authorName: currentUser.name,
          content,
          createdAt: new Date().toISOString()
      };
      
      const newComments = [...article.comments, newComment];
      await storage.addComment(articleId, newComments);
  };

  const navigateToTag = (tag: string) => {
      // Push history before navigation
      const mainEl = document.querySelector('main');
      const currentScrollY = mainEl?.scrollTop || 0;
      setNavHistory(prev => [
          ...prev, 
          { 
              view, 
              topicId: selectedTopicId, 
              articleId: selectedArticleId, 
              libraryId: selectedLibraryId,
              scrollY: currentScrollY 
          }
      ]);

      setActiveTag(tag);
      setView('tag_search');
  };

  const navigateToArticle = (articleId: string) => {
      const cleanId = articleId.trim();
      const art = articles.find(a => a.id === cleanId);
      if (art) {
          // Push current state to history WITH SCROLL POSITION
          const mainEl = document.querySelector('main');
          const currentScrollY = mainEl?.scrollTop || 0;
          setNavHistory(prev => [
              ...prev, 
              { 
                  view, 
                  topicId: selectedTopicId, 
                  articleId: selectedArticleId, 
                  libraryId: selectedLibraryId, // Save the open library card ID
                  scrollY: currentScrollY 
              }
          ]);

          setSelectedTopicId(art.topicId);
          setSelectedArticleId(art.id);
          setView('reading_article');
          // Reset scroll for new article
          setTimeout(() => {
              const main = document.querySelector('main');
              if (main) main.scrollTo(0, 0);
          }, 0);
      } else {
          alert("Scroll not found: " + cleanId);
      }
  };

  const handleBack = () => {
      if (navHistory.length === 0) return;
      
      const lastState = navHistory[navHistory.length - 1];
      setNavHistory(prev => prev.slice(0, -1)); // Pop
      
      setView(lastState.view);
      setSelectedTopicId(lastState.topicId);
      setSelectedArticleId(lastState.articleId);
      
      // RESTORE LIBRARY MODAL IF APPLICABLE
      if (lastState.view === 'library') {
          setSelectedLibraryId(lastState.libraryId);
      } else {
          setSelectedLibraryId(null);
      }
      
      // RESTORE SCROLL POSITION on Main Element
      setTimeout(() => {
          const main = document.querySelector('main');
          if (main) main.scrollTo(0, lastState.scrollY);
      }, 0);
  };

  const openTopicDetail = (topicId: string) => {
      setSelectedTopicId(topicId);
      setView('topic_detail');
  };

  // Sidebar
  const renderSidebar = () => (
    <aside className={`${isSidebarCollapsed ? 'w-16' : 'w-full md:w-64'} bg-parchment-300 min-h-screen border-r border-parchment-400 p-4 md:p-6 flex flex-col shrink-0 transition-all duration-300 relative`}>
      {/* Toggle Button Moved to Bottom */}
      <button 
        onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        className="hidden md:flex absolute -right-3 bottom-10 bg-parchment-400 border border-parchment-500 rounded-full p-1 text-yellow-900 shadow-sm z-10 hover:bg-yellow-700 hover:text-white transition-colors"
      >
        {isSidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>

      <div className={`mb-8 cursor-pointer overflow-hidden ${isSidebarCollapsed ? 'flex justify-center' : ''}`} onClick={() => setView('home')}>
        {isSidebarCollapsed ? (
             <Feather className="text-yellow-800" size={24} />
        ) : (
            <h1 className="font-display text-2xl font-bold text-parchment-900 flex items-start gap-2 leading-tight">
                <Feather className="text-yellow-800 shrink-0 mt-1" />
                <span className="flex flex-col">
                    <span>The Living</span>
                    <span>Chronicles</span>
                </span>
            </h1>
        )}
      </div>

      <div className="mb-6">
          {currentUser ? (
              <div className={`bg-parchment-200 p-3 rounded border border-parchment-400 flex items-center gap-2 shadow-sm ${isSidebarCollapsed ? 'justify-center p-2' : ''}`}>
                  <img src={currentUser.avatar} alt="Avatar" className="w-8 h-8 rounded-full" />
                  {!isSidebarCollapsed && (
                    <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-parchment-900 truncate">{currentUser.name}</p>
                        <button onClick={logout} className="text-xs text-red-700 hover:underline flex items-center gap-1 mt-1"><LogOut size={10} /> Leave</button>
                    </div>
                  )}
              </div>
          ) : isLoggingIn && !isSidebarCollapsed ? (
              <form onSubmit={handleLogin} className="bg-parchment-200 p-4 rounded border border-parchment-400 animate-in fade-in slide-in-from-left-2 shadow-sm space-y-2">
                 {/* ... login form ... */}
                 <h4 className="text-xs font-bold text-parchment-800 uppercase mb-1">Identify Yourself</h4>
                 <div className="relative">
                     <input required type="email" placeholder="Email (Identity)" className="w-full pl-7 p-2 text-sm border border-parchment-300 rounded focus:border-yellow-600 outline-none bg-white font-sans text-parchment-900 placeholder-parchment-400" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} />
                     <Mail size={14} className="absolute left-2 top-2.5 text-parchment-500"/>
                 </div>
                 <div className="relative">
                    <input required type="text" placeholder="Pen Name" className="w-full pl-7 p-2 text-sm border border-parchment-300 rounded focus:border-yellow-600 outline-none bg-white font-serif text-parchment-900 placeholder-parchment-400" value={loginName} onChange={(e) => setLoginName(e.target.value)} />
                    <UserIcon size={14} className="absolute left-2 top-2.5 text-parchment-500"/>
                 </div>
                 <div className="flex gap-2 pt-1">
                    <button type="submit" className="flex-1 bg-yellow-700 text-white py-1 rounded text-xs font-bold uppercase hover:bg-yellow-800 transition-colors">Confirm</button>
                    <button type="button" onClick={() => setIsLoggingIn(false)} className="px-2 text-parchment-600 hover:text-red-600 transition-colors"><X size={16} /></button>
                 </div>
              </form>
          ) : (
              <button 
                onClick={() => {
                    setIsLoggingIn(true);
                    if (isSidebarCollapsed) setIsSidebarCollapsed(false);
                }} 
                className={`w-full bg-parchment-100 border border-parchment-400 text-yellow-900 p-3 rounded shadow-sm hover:bg-white hover:border-yellow-600 flex items-center justify-center gap-2 text-sm font-bold uppercase tracking-wider transition-all ${isSidebarCollapsed ? 'px-0' : 'px-4'}`}
                title="Identify as Scribe"
              >
                  <LogIn size={16} />
                  {!isSidebarCollapsed && "Identify as Scribe"}
              </button>
          )}
      </div>

      <nav className="space-y-6">
        {currentUser && (
            <button 
            onClick={() => {
                setEditingTopic(null);
                setIsCreatingTopic(true);
                if(isSidebarCollapsed) setIsSidebarCollapsed(false);
            }}
            className={`w-full flex items-center justify-center gap-2 bg-yellow-700 text-white p-3 rounded shadow hover:bg-yellow-800 transition-all font-bold uppercase tracking-wider text-xs ${isSidebarCollapsed ? 'px-0' : ''}`}
            title="New Chronicle"
            >
            <PlusCircle size={16} /> 
            {!isSidebarCollapsed && "New Chronicle"}
            </button>
        )}

        <div>
          {!isSidebarCollapsed && <h3 className="text-sm font-bold text-parchment-700 uppercase tracking-wider mb-3">Compendium</h3>}
          <ul className="space-y-2">
            {['All', 'Nature', 'History', 'Culture', 'Character'].map(cat => (
              <li key={cat}>
                <button
                  onClick={() => { setActiveCategory(cat as any); setView('home'); setSearchQuery(''); }}
                  className={`w-full text-left px-3 py-2 rounded transition-colors flex items-center gap-2 ${activeCategory === cat && view === 'home' ? 'bg-parchment-100 text-yellow-900 font-bold shadow-sm' : 'text-parchment-800 hover:bg-parchment-400/50'} ${isSidebarCollapsed ? 'justify-center px-0' : ''}`}
                  title={cat}
                >
                  {cat === 'All' && <Search size={16} />}
                  {cat !== 'All' && <span className={`w-4 h-4 rounded-full bg-parchment-500/30 ${isSidebarCollapsed ? 'w-3 h-3' : ''}`}></span>}
                  {!isSidebarCollapsed && cat}
                </button>
              </li>
            ))}
            
            {/* LIBRARY ENTRY */}
            <li className="pt-2 border-t border-parchment-400/30 mt-2">
                <button
                    onClick={() => {
                        setView('library');
                        setSelectedLibraryId(null);
                    }}
                    className={`w-full text-left px-3 py-2 rounded transition-colors flex items-center gap-2 ${view === 'library' ? 'bg-parchment-100 text-yellow-900 font-bold shadow-sm' : 'text-parchment-800 hover:bg-parchment-400/50'} ${isSidebarCollapsed ? 'justify-center px-0' : ''}`}
                    title="Library"
                >
                    <Book size={16} />
                    {!isSidebarCollapsed && "Library"}
                </button>
            </li>

             <li className="pt-2 border-t border-parchment-400/30 mt-2">
                <button
                    onClick={() => setView('introduction')}
                    className={`w-full text-left px-3 py-2 rounded transition-colors flex items-center gap-2 ${view === 'introduction' ? 'bg-parchment-100 text-yellow-900 font-bold shadow-sm' : 'text-parchment-800 hover:bg-parchment-400/50'} ${isSidebarCollapsed ? 'justify-center px-0' : ''}`}
                    title="Introduction"
                >
                    <Compass size={16} />
                    {!isSidebarCollapsed && "Introduction"}
                </button>
            </li>
            <li>
                <button
                    onClick={() => setView('information')}
                    className={`w-full text-left px-3 py-2 rounded transition-colors flex items-center gap-2 ${view === 'information' ? 'bg-parchment-100 text-yellow-900 font-bold shadow-sm' : 'text-parchment-800 hover:bg-parchment-400/50'} ${isSidebarCollapsed ? 'justify-center px-0' : ''}`}
                    title="Information"
                >
                    <Info size={16} />
                    {!isSidebarCollapsed && "Information"}
                </button>
            </li>
          </ul>
        </div>
      </nav>
      
      {!isSidebarCollapsed && (
          <div className="mt-auto pt-6 border-t border-parchment-400 text-xs text-parchment-700 text-center"><p>&copy; 2026</p></div>
      )}
    </aside>
  );

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-parchment-200">
      {renderSidebar()}
      
      {/* GLOBAL MODALS */}
      {isCreatingTopic && (
        <CreateTopicModal 
          initialData={editingTopic ? { title: editingTopic.title, category: editingTopic.category, description: editingTopic.description } : undefined}
          onClose={() => { setIsCreatingTopic(false); setEditingTopic(null); }}
          onCreate={handleCreateTopic}
        />
      )}

      {deleteTarget && (
        <DeleteModal 
            type={deleteTarget.type}
            title={deleteTarget.title}
            onConfirm={executeDelete}
            onCancel={() => setDeleteTarget(null)}
        />
      )}
      
      <main className={`flex-1 w-full transition-all duration-300 ${view === 'editor' ? 'overflow-hidden h-screen' : 'overflow-y-auto'}`}>
        <div className={view === 'editor' ? 'h-full' : 'max-w-6xl mx-auto p-6 md:p-12'}>
          {/* ... (Home and other views same as previous) ... */}
          
          {/* VIEW: HOME */}
          {view === 'home' && (
            <div className="animate-fade-in">
              <div className="mb-8 border-b-2 border-parchment-400 pb-6 flex flex-col md:flex-row justify-between items-end gap-4">
                 <div>
                   <h2 className="text-4xl font-display font-bold text-parchment-900 mb-2">{activeCategory === 'All' ? 'The Great Archives' : `${activeCategory} Archives`}</h2>
                   <p className="font-serif text-lg text-parchment-700">Select a topic to view the subjective truth.</p>
                 </div>
                 <div className="relative w-full md:w-64">
                    <input type="text" placeholder="Search ID, Title or #tag..." className="w-full pl-10 pr-4 py-2 bg-parchment-100 border border-parchment-300 rounded focus:border-yellow-600 outline-none font-serif placeholder-parchment-500 text-parchment-900" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                    <Search className="absolute left-3 top-2.5 text-parchment-500" size={16} />
                 </div>
              </div>

              {/* SEARCH RESULTS DISPLAY */}
              {searchQuery.trim() ? (
                  <div className="space-y-8">
                      {/* Topic Results */}
                      {matchedTopics.length > 0 && (
                          <div>
                              <h3 className="text-xl font-bold text-parchment-800 mb-4 flex items-center gap-2"><BookOpen size={20}/> Matching Subjects</h3>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {matchedTopics.map(topic => {
                                    const count = articles.filter(a => a.topicId === topic.id).length;
                                    const hasSkullVoted = currentUser && (topic.skullVotes || []).includes(currentUser.id);
                                    return (
                                        <div key={topic.id} onClick={() => openTopicDetail(topic.id)} className="group bg-parchment-100 p-6 border border-parchment-300 hover:border-yellow-600 hover:shadow-lg transition-all cursor-pointer rounded-sm relative overflow-hidden">
                                            {/* ... Topic Card Content ... */}
                                            <div className="flex justify-between items-start mb-2">
                                                <h3 className="text-2xl font-display font-bold text-parchment-900 group-hover:text-yellow-800 transition-colors">
                                                    <span className="text-xs bg-parchment-300 px-1 rounded mr-2 align-middle text-parchment-700">{topic.id}</span>
                                                    {topic.title}
                                                </h3>
                                            </div>
                                            <p className="font-serif text-parchment-700 mb-4 whitespace-pre-wrap break-words line-clamp-4">{topic.description}</p>
                                            <div className="flex justify-between items-center text-sm text-parchment-500">
                                                <span className="uppercase tracking-wider text-xs font-bold bg-parchment-200 px-2 py-1 rounded">{topic.category}</span>
                                                <span className="flex items-center gap-1"><BookOpen size={14} /> {count} Records</span>
                                            </div>
                                        </div>
                                    );
                                })}
                              </div>
                          </div>
                      )}

                      {/* Article Results */}
                      {matchedArticles.length > 0 && (
                          <div>
                              <h3 className="text-xl font-bold text-parchment-800 mb-4 flex items-center gap-2"><Feather size={20}/> Matching Chronicles</h3>
                              <div className="grid grid-cols-1 gap-4">
                                  {matchedArticles.map(article => (
                                      <div key={article.id} onClick={() => navigateToArticle(article.id)} className="p-4 bg-white border border-parchment-300 hover:border-yellow-600 hover:shadow-md cursor-pointer flex justify-between items-center rounded-sm">
                                          <div>
                                              <h4 className="font-bold text-lg text-parchment-900 flex items-center gap-2">
                                                <span className="text-xs bg-parchment-200 px-1 rounded border border-parchment-300">{article.id}</span>
                                                {article.title}
                                              </h4>
                                              <p className="text-sm text-parchment-600 italic">in {(topics.find(t=>t.id === article.topicId)?.title) || 'Unknown Subject'}</p>
                                          </div>
                                          <ArrowLeft className="rotate-180 text-parchment-400" size={16} />
                                      </div>
                                  ))}
                              </div>
                          </div>
                      )}
                      
                      {matchedTopics.length === 0 && matchedArticles.length === 0 && (
                          <div className="text-center py-12 opacity-60">
                              <p className="text-xl font-serif text-parchment-600">No scrolls found matching your inquiry.</p>
                          </div>
                      )}
                  </div>
              ) : (
                /* DEFAULT VIEW (Just Topics) */
                matchedTopics.length === 0 ? (
                    <div className="text-center py-20 opacity-60">
                    <Feather className="mx-auto h-16 w-16 text-parchment-400 mb-4" />
                    <p className="text-xl font-serif text-parchment-600">
                        {topics.length === 0 ? "Connecting to the archives..." : "No scrolls found matching your inquiry."}
                    </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {matchedTopics.map(topic => {
                        const count = articles.filter(a => a.topicId === topic.id).length;
                        const hasSkullVoted = currentUser && (topic.skullVotes || []).includes(currentUser.id);

                        return (
                        <div key={topic.id} onClick={() => openTopicDetail(topic.id)} className="group bg-parchment-100 p-6 border border-parchment-300 hover:border-yellow-600 hover:shadow-lg transition-all cursor-pointer rounded-sm relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-16 h-16 bg-yellow-600/10 -mr-8 -mt-8 rounded-full blur-xl group-hover:bg-yellow-600/20 transition-all"></div>
                            
                            <div className="flex justify-between items-start mb-2">
                                <h3 className="text-2xl font-display font-bold text-parchment-900 group-hover:text-yellow-800 transition-colors">
                                    <span className="text-xs bg-parchment-300 px-1 rounded mr-2 align-middle text-parchment-700">{topic.id}</span>
                                    {topic.title}
                                </h3>
                                <button 
                                    onClick={(e) => { e.stopPropagation(); handleSkullVote(topic.id); }}
                                    className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded border transition-colors ${hasSkullVoted ? 'bg-red-800 text-white border-red-900' : 'bg-parchment-200 text-parchment-400 border-parchment-300 hover:text-red-600 hover:border-red-400'}`}
                                    title="Vote to Purge"
                                >
                                    <Skull size={14} /> {(topic.skullVotes || []).length}
                                </button>
                            </div>
                            
                            <p className="font-serif text-parchment-700 mb-4 whitespace-pre-wrap break-words line-clamp-4">{topic.description}</p>
                            <div className="flex justify-between items-center text-sm text-parchment-500">
                            <span className="uppercase tracking-wider text-xs font-bold bg-parchment-200 px-2 py-1 rounded">{topic.category}</span>
                            <span className="flex items-center gap-1"><BookOpen size={14} /> {count} Records</span>
                            </div>
                        </div>
                        );
                    })}
                    </div>
                )
              )}
            </div>
          )}

          {/* VIEW: LIBRARY */}
          {view === 'library' && (
              <LibraryView 
                items={libraryItems}
                currentUser={currentUser}
                selectedId={selectedLibraryId}
                onSelect={setSelectedLibraryId}
                onSaveItem={storage.saveLibraryItem}
                onDeleteItem={storage.deleteLibraryItem}
                onNavigateToArticle={navigateToArticle}
              />
          )}

          {/* VIEW: INTRODUCTION */}
          {view === 'introduction' && globalContent && (
             <div className="animate-fade-in">
                 <h2 className="text-4xl font-display font-bold text-parchment-900 mb-6 flex items-center gap-2">
                    <Compass className="text-yellow-800" /> Introduction
                 </h2>
                 <p className="text-parchment-700 font-serif mb-8 text-lg">The foundational pillars of our collective reality.</p>
                 
                 <AdminSection 
                    label="World Fundamentals" 
                    content={globalContent.intro.fundamentals}
                    isFixedLabel={true}
                    onSave={(l, c) => updateIntroSection('fundamentals', c)}
                 />

                 <AdminSection 
                    label="The Writer's Compass" 
                    content={globalContent.intro.compass}
                    isFixedLabel={true}
                    onSave={(l, c) => updateIntroSection('compass', c)}
                 />

                 <AdminSection 
                    label="World Building Laws" 
                    content={globalContent.intro.laws}
                    isFixedLabel={true}
                    warningMessage="All details written must comply with these 5 keywords: FRAGILE, CYCLICAL, CORRUPT, INTERCONNECTED, UNCERTAIN"
                    onSave={(l, c) => updateIntroSection('laws', c)}
                 />
                 
                 <AdminSection 
                    label="Game Rules" 
                    content={globalContent.intro.gameRules}
                    isFixedLabel={true}
                    onSave={(l, c) => updateIntroSection('gameRules', c)}
                 />
             </div>
          )}

          {/* VIEW: INFORMATION */}
          {view === 'information' && globalContent && (
             <div className="animate-fade-in">
                 <h2 className="text-4xl font-display font-bold text-parchment-900 mb-6 flex items-center gap-2">
                    <Info className="text-yellow-800" /> Information
                 </h2>
                 <p className="text-parchment-700 font-serif mb-8 text-lg">General notices and administrative records.</p>
                 
                 {globalContent.info.map((info, idx) => (
                     <AdminSection 
                        key={idx}
                        label={info.label} 
                        content={info.content}
                        onSave={(l, c) => updateInfoBlock(idx, l, c)}
                     />
                 ))}
             </div>
          )}

          {/* VIEW: TAG SEARCH */}
          {view === 'tag_search' && (
              <div className="animate-fade-in">
                  <div className="mb-6 flex items-center gap-2">
                      <button onClick={() => navHistory.length > 0 ? handleBack() : setView('home')} className="text-parchment-600 hover:text-parchment-900 flex items-center gap-1">
                        <ArrowLeft size={16}/> Back
                      </button>
                      <h2 className="text-3xl font-display font-bold text-parchment-900">Tag: #{activeTag.replace(/^#/, '')}</h2>
                  </div>
                  <div className="grid gap-6">
                      {tagArticles.map(article => (
                          <div key={article.id} onClick={() => navigateToArticle(article.id)} className="p-6 bg-parchment-100 border border-parchment-300 cursor-pointer hover:shadow-md">
                              <h3 className="text-xl font-bold">
                                  <span className="text-xs bg-parchment-200 text-parchment-600 px-1 rounded mr-2 align-middle">{article.id}</span>
                                  {article.title}
                              </h3>
                              <p className="text-sm italic text-parchment-600">by {article.narratorIdentity}</p>
                          </div>
                      ))}
                  </div>
              </div>
          )}

          {/* VIEW: TOPIC DETAIL (List of Summaries) */}
          {view === 'topic_detail' && currentTopic && (
            <div className="animate-fade-in">
               <button onClick={() => setView('home')} className="mb-6 text-parchment-600 hover:text-parchment-900 font-serif flex items-center gap-1">← Return to Archives</button>
               <div className="mb-8 p-6 bg-parchment-100 border-2 border-parchment-300 rounded-sm shadow-sm">
                 <div className="flex justify-between items-start">
                   <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="uppercase tracking-widest text-xs font-bold text-yellow-700">{currentTopic.category}</span>
                        <span className="text-xs font-bold text-parchment-500 bg-white border border-parchment-300 px-2 rounded">ID: {currentTopic.id}</span>
                      </div>
                      <h1 className="text-5xl font-display font-bold text-parchment-900 mt-2">{currentTopic.title}</h1>
                   </div>
                   <div className="flex gap-2">
                       {currentUser && currentTopic.authorId === currentUser.id && (
                             <button 
                             onClick={() => { setEditingTopic(currentTopic); setIsCreatingTopic(true); }}
                             className="bg-parchment-50 text-yellow-700 border border-yellow-200 px-3 py-1 text-xs uppercase font-bold tracking-widest hover:bg-yellow-100 flex items-center gap-2 rounded transition-colors"
                             >
                                 <Edit size={14} /> Edit Subject
                             </button>
                       )}
                       {currentUser && (
                        <button 
                            onClick={() => requestDeleteTopic(currentTopic.id)}
                            className="bg-red-50 text-red-700 border border-red-200 px-3 py-1 text-xs uppercase font-bold tracking-widest hover:bg-red-100 flex items-center gap-2 rounded transition-colors"
                        >
                            <Trash2 size={14} /> Burn Subject
                        </button>
                       )}
                   </div>
                 </div>
                 <p className="font-serif text-xl italic text-parchment-600 mt-4 max-w-3xl leading-relaxed whitespace-pre-wrap break-words">{currentTopic.description}</p>
                 
                 <div className="mt-6 pt-6 border-t border-parchment-300 flex items-center justify-between">
                     <span className="text-parchment-500 font-sans text-sm">{topicArticles.length} Perspectives Recorded</span>
                     <button onClick={() => startForking(currentTopic.id)} className="bg-yellow-700 text-white px-4 py-2 rounded shadow hover:bg-yellow-800 font-bold uppercase text-xs tracking-wider flex items-center gap-2">
                        <PlusCircle size={14} /> Add Perspective
                     </button>
                 </div>
               </div>
               
               {/* List of Perspective Cards */}
               <div className="space-y-4">
                 <h3 className="font-display font-bold text-2xl text-parchment-800 mb-4 border-b border-parchment-300 pb-2">Recorded Perspectives</h3>
                 
                 {topicArticles.length === 0 ? (
                      <div className="text-center py-12 border border-dashed border-parchment-400 rounded">
                          <p className="text-parchment-600 italic">This history has yet to be written.</p>
                      </div>
                 ) : (
                    topicArticles.map((article) => {
                        const isCanon = article.id === canonArticleId;
                        return (
                            <div 
                                key={article.id} 
                                onClick={() => navigateToArticle(article.id)}
                                className="bg-white p-6 border border-parchment-300 hover:border-yellow-600 hover:shadow-md transition-all cursor-pointer relative group rounded-sm"
                            >
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h4 className="text-xl font-bold text-parchment-900 font-display flex items-center gap-2">
                                            {article.title}
                                            {isCanon && <span className="bg-yellow-100 text-yellow-800 text-[10px] px-2 py-0.5 rounded border border-yellow-200 uppercase tracking-wide">Canon</span>}
                                        </h4>
                                        <div className="text-sm text-parchment-600 mt-1 flex items-center gap-2 font-sans">
                                            <span className="font-bold bg-parchment-100 px-1 rounded text-xs border border-parchment-200">{article.id}</span>
                                            <span>•</span>
                                            <span>Narrated by <span className="italic">{article.narratorIdentity}</span></span>
                                            <span>•</span>
                                            <span className="text-xs">{new Date(article.createdAt).toLocaleDateString()}</span>
                                            <span className="ml-2 flex items-center gap-1 text-yellow-700 font-bold bg-yellow-50 px-1 rounded border border-yellow-100">
                                                <ThumbsUp size={10} /> {article.upvotes}
                                            </span>
                                        </div>
                                        
                                        {/* Summary / Preview */}
                                        <p className="mt-3 text-parchment-700 font-serif line-clamp-4 whitespace-pre-wrap break-words">
                                            {article.preface ? (
                                                article.preface.replace(/<[^>]*>?/gm, '') 
                                            ) : (
                                                (article.content.find(b => b.type === 'text') as any)?.value.substring(0, 150) + "..."
                                            )}
                                        </p>
                                        
                                        <div className="mt-3 flex gap-2">
                                            {article.tags.map(tag => (
                                                <button
                                                    key={tag}
                                                    onClick={(e) => { e.stopPropagation(); navigateToTag(tag); }}
                                                    className="text-xs text-blue-800 bg-blue-50 px-2 py-0.5 rounded font-sans hover:bg-blue-100 hover:underline transition-colors border border-blue-100"
                                                >
                                                    #{tag.replace(/^#/, '')}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="text-parchment-400 group-hover:text-yellow-700 transition-colors">
                                        <BookOpen size={20} />
                                    </div>
                                </div>
                            </div>
                        );
                    })
                 )}
               </div>
            </div>
          )}

          {/* VIEW: ARTICLE READER (Full Wiki) */}
          {view === 'reading_article' && (
             !currentArticle ? (
                // Fallback state if article is deleted or invalid ID
                <div className="animate-fade-in flex flex-col items-center justify-center py-20 text-center">
                    <Feather className="w-16 h-16 text-parchment-300 mb-4" />
                    <h3 className="text-2xl font-display font-bold text-parchment-500">Scroll Unreadable</h3>
                    <p className="text-parchment-600 italic mt-2">The text you seek has been burned or does not exist.</p>
                    <button onClick={() => setView('home')} className="mt-6 text-yellow-800 hover:underline">Return to Archives</button>
                </div>
             ) : (
                 currentTopic && (
                    <div className="animate-fade-in">
                        <button onClick={() => { setSelectedArticleId(null); setView('topic_detail'); }} className="mb-4 text-parchment-600 hover:text-parchment-900 font-serif flex items-center gap-1">
                            <ArrowLeft size={16} /> Back to {currentTopic.title}
                        </button>
                        
                        <ArticleView 
                            article={currentArticle} 
                            topic={currentTopic}
                            isCanon={currentArticle.id === canonArticleId}
                            userVoteId={userTopicVotes[currentTopic.id]}
                            currentUser={currentUser}
                            canGoBack={navHistory.length > 0}
                            onBack={handleBack}
                            onVote={handleVote}
                            onUpdateVariable={handleUpdateVariable}
                            onFork={startForking}
                            onViewVariants={() => openTopicDetail(currentTopic.id)}
                            onDelete={requestDeleteArticle} 
                            onEdit={startEditingArticle}
                            onTagClick={navigateToTag}
                            onCitationClick={navigateToArticle}
                            onAddComment={handleAddComment}
                        />
                    </div>
                 )
             )
          )}

          {/* VIEW: EDITOR */}
          {view === 'editor' && editorTopicId && (
            // Editor now handles its own layout, filling the full height of the non-scrolling main
            <Editor 
              topic={topics.find(t => t.id === editorTopicId)!}
              existingArticles={articles}
              initialArticle={editingArticleId ? articles.find(a => a.id === editingArticleId) : null}
              onSave={handlePublish}
              onCancel={() => {
                 // Fix for blank screen issue:
                 // If editing an existing article, return to reading it.
                 // If creating new/forking, return to topic detail (ensuring topic is selected).
                 if (editingArticleId && selectedArticleId) {
                     setView('reading_article');
                 } else {
                     if (editorTopicId) setSelectedTopicId(editorTopicId);
                     setView('topic_detail');
                 }
                 setEditingArticleId(null);
                 setEditorTopicId(null);
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
