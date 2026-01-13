
import { Article, Topic, User, GlobalContent, LibraryItem } from '../types';

// Using localStorage to persist data for the demo
const STORAGE_KEYS = {
  TOPICS: 'tlc_topics',
  ARTICLES: 'tlc_articles',
  USERS: 'tlc_users',
  GLOBAL: 'tlc_global_content',
  LIBRARY: 'tlc_library'
};

// Default Global Content
const DEFAULT_GLOBAL: GlobalContent = {
  info: [
    { label: '', content: '' },
    { label: '', content: '' },
    { label: '', content: '' }
  ],
  intro: {
    fundamentals: 'The world is breathing...',
    compass: 'We write not to define, but to explore.',
    laws: 'Strict adherence required.',
    gameRules: 'Respect the narrative flow.'
  }
};

// Helper to simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Simple event bus for subscriptions
const listeners: { 
    topics: ((topics: Topic[]) => void)[], 
    articles: ((articles: Article[]) => void)[],
    global: ((content: GlobalContent) => void)[],
    library: ((items: LibraryItem[]) => void)[]
} = {
  topics: [],
  articles: [],
  global: [],
  library: []
};

const getLocalTopics = (): Topic[] => {
    try {
        const s = localStorage.getItem(STORAGE_KEYS.TOPICS);
        const topics = s ? JSON.parse(s) : [];
        // Migration: Ensure skullVotes exists
        return topics.map((t: any) => ({
            ...t,
            skullVotes: t.skullVotes || []
        }));
    } catch (e) { return []; }
};

const getLocalArticles = (): Article[] => {
    try {
        const s = localStorage.getItem(STORAGE_KEYS.ARTICLES);
        const arts = s ? JSON.parse(s) : [];
        return arts.map((a: any) => ({
            ...a,
            history: a.history || [] // Ensure history array exists
        }));
    } catch (e) { return []; }
};

const getLocalUsers = (): Record<string, User> => {
    try {
        const s = localStorage.getItem(STORAGE_KEYS.USERS);
        return s ? JSON.parse(s) : {};
    } catch (e) { return {}; }
};

const getLocalGlobal = (): GlobalContent => {
    try {
        const s = localStorage.getItem(STORAGE_KEYS.GLOBAL);
        if (s) {
            const data = JSON.parse(s);
            if (!data.intro.gameRules) {
                data.intro = { ...DEFAULT_GLOBAL.intro, ...data.intro, gameRules: data.intro.gameRules || DEFAULT_GLOBAL.intro.gameRules };
            }
            return data;
        }
        return DEFAULT_GLOBAL;
    } catch (e) { return DEFAULT_GLOBAL; }
};

const getLocalLibrary = (): LibraryItem[] => {
    try {
        const s = localStorage.getItem(STORAGE_KEYS.LIBRARY);
        return s ? JSON.parse(s) : [];
    } catch (e) { return []; }
};

const notify = (type: 'topics' | 'articles' | 'global' | 'library') => {
    if (type === 'topics') {
        const data = getLocalTopics();
        listeners.topics.forEach(cb => cb(data));
    } else if (type === 'articles') {
        const data = getLocalArticles();
        listeners.articles.forEach(cb => cb(data));
    } else if (type === 'global') {
        const data = getLocalGlobal();
        listeners.global.forEach(cb => cb(data));
    } else if (type === 'library') {
        const data = getLocalLibrary();
        listeners.library.forEach(cb => cb(data));
    }
};

export const storage = {
  subscribeTopics: (callback: (topics: Topic[]) => void) => {
    listeners.topics.push(callback);
    setTimeout(() => callback(getLocalTopics()), 0);
    return () => {
        listeners.topics = listeners.topics.filter(c => c !== callback);
    };
  },

  subscribeArticles: (callback: (articles: Article[]) => void) => {
    listeners.articles.push(callback);
    setTimeout(() => callback(getLocalArticles()), 0);
    return () => {
        listeners.articles = listeners.articles.filter(c => c !== callback);
    };
  },

  subscribeGlobal: (callback: (content: GlobalContent) => void) => {
    listeners.global.push(callback);
    setTimeout(() => callback(getLocalGlobal()), 0);
    return () => {
        listeners.global = listeners.global.filter(c => c !== callback);
    };
  },

  subscribeLibrary: (callback: (items: LibraryItem[]) => void) => {
      listeners.library.push(callback);
      setTimeout(() => callback(getLocalLibrary()), 0);
      return () => {
          listeners.library = listeners.library.filter(c => c !== callback);
      };
  },

  saveTopic: async (topic: Topic) => {
    await delay(300);
    const topics = getLocalTopics();
    const idx = topics.findIndex(t => t.id === topic.id);
    if (idx >= 0) topics[idx] = topic;
    else topics.push(topic);
    localStorage.setItem(STORAGE_KEYS.TOPICS, JSON.stringify(topics));
    notify('topics');
  },

  deleteTopic: async (topicId: string) => {
    await delay(300);
    let topics = getLocalTopics();
    topics = topics.filter(t => t.id !== topicId);
    localStorage.setItem(STORAGE_KEYS.TOPICS, JSON.stringify(topics));
    
    // Cascade delete articles
    let articles = getLocalArticles();
    articles = articles.filter(a => a.topicId !== topicId);
    localStorage.setItem(STORAGE_KEYS.ARTICLES, JSON.stringify(articles));
    
    notify('topics');
    notify('articles');
  },

  saveArticle: async (article: Article) => {
    await delay(300);
    const articles = getLocalArticles();
    const idx = articles.findIndex(a => a.id === article.id);
    if (idx >= 0) articles[idx] = article;
    else articles.push(article);
    localStorage.setItem(STORAGE_KEYS.ARTICLES, JSON.stringify(articles));
    notify('articles');
  },

  deleteArticle: async (articleId: string) => {
    await delay(300);
    let articles = getLocalArticles();
    articles = articles.filter(a => a.id !== articleId);
    localStorage.setItem(STORAGE_KEYS.ARTICLES, JSON.stringify(articles));
    notify('articles');
  },

  saveUser: async (user: User) => {
    await delay(300);
    const users = getLocalUsers();
    users[user.id] = user;
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    return user;
  },

  getUserByEmail: async (email: string): Promise<User | undefined> => {
    await delay(300);
    const users = getLocalUsers();
    return Object.values(users).find((u: User) => u.email === email);
  },
  
  updateArticleVotes: async (articleId: string, newUpvotes: number) => {
    const articles = getLocalArticles();
    const article = articles.find(a => a.id === articleId);
    if (article) {
        article.upvotes = newUpvotes;
        localStorage.setItem(STORAGE_KEYS.ARTICLES, JSON.stringify(articles));
        notify('articles');
    }
  },

  updateArticleContent: async (articleId: string, newContent: any[]) => {
    const articles = getLocalArticles();
    const article = articles.find(a => a.id === articleId);
    if (article) {
        article.content = newContent;
        localStorage.setItem(STORAGE_KEYS.ARTICLES, JSON.stringify(articles));
        notify('articles');
    }
  },
  
  addComment: async (articleId: string, newComments: any[]) => {
      const articles = getLocalArticles();
      const article = articles.find(a => a.id === articleId);
      if (article) {
          article.comments = newComments;
          localStorage.setItem(STORAGE_KEYS.ARTICLES, JSON.stringify(articles));
          notify('articles');
      }
  },

  saveGlobalContent: async (content: GlobalContent) => {
      await delay(300);
      localStorage.setItem(STORAGE_KEYS.GLOBAL, JSON.stringify(content));
      notify('global');
  },

  // --- LIBRARY METHODS ---
  saveLibraryItem: async (item: LibraryItem) => {
      await delay(300);
      const items = getLocalLibrary();
      const idx = items.findIndex(i => i.id === item.id);
      if (idx >= 0) items[idx] = item;
      else items.push(item);
      localStorage.setItem(STORAGE_KEYS.LIBRARY, JSON.stringify(items));
      notify('library');
  },

  deleteLibraryItem: async (itemId: string) => {
      await delay(300);
      let items = getLocalLibrary();
      items = items.filter(i => i.id !== itemId);
      localStorage.setItem(STORAGE_KEYS.LIBRARY, JSON.stringify(items));
      notify('library');
  }
};
