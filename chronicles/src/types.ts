
export type Category = 'History' | 'Nature' | 'Culture' | 'Character';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
}

export interface Comment {
  id: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface Revision {
  id: string;
  timestamp: string;
  authorName: string;
  contentSnapshot: string; // Plain text snapshot of the content at that time
}

export interface VariableBlock {
  type: 'variable';
  value: number;
  var_id: string;
  label: string;
  lastEditedBy?: string;
}

export interface TextBlock {
  type: 'text';
  value: string;
}

export interface ImageBlock {
  type: 'image';
  url: string;
  caption: string;
}

// Wiki Link (#text#) - Blue, clickable, NO footer entry
export interface CitationBlock {
  type: 'citation';
  refId: string;   
  refTitle: string; 
  label?: string;   
}

// Manual Citation (/text/) - Black, numbered, YES footer entry
export interface FootnoteBlock {
  type: 'footnote';
  content: string; // The text shown in paragraph
  refId?: string;  // Optional linked ID
  label?: string;  // Extra info for the footer
}

export type ContentBlock = VariableBlock | TextBlock | ImageBlock | CitationBlock | FootnoteBlock;

export interface Article {
  id: string;
  topicId: string;
  title: string;
  authorId: string;
  narratorIdentity: string; // The Name
  preface: string; // The POV Body / Context
  content: ContentBlock[];
  references: string; // New field for manual references at the bottom
  upvotes: number;
  createdAt: string;
  tags: string[];
  comments: Comment[];
  history: Revision[]; // Edit history
}

export interface Topic {
  id: string;
  title: string;
  category: Category;
  description: string;
  authorId?: string; // Added to allow editing
  skullVotes: string[]; // Array of User IDs who voted to purge this topic
}

// New Types for Global Compendium Content
export interface InfoBlock {
  label: string;
  content: string;
}

export interface IntroContent {
  fundamentals: string;
  compass: string;
  laws: string;
  gameRules: string;
}

export interface GlobalContent {
  info: InfoBlock[]; // Array of 3 blocks
  intro: IntroContent;
}

// --- LIBRARY TYPES ---
export type LibraryCategory = 'LOCATIONS' | 'BESTIARY' | 'THE FIGURES' | 'ARTS & ARTIFACTS';

export interface LibraryItem {
  id: string;
  category: LibraryCategory;
  name: string;
  description: string;
  imageUrl?: string;
  linkedArticleIds?: string[]; // Changed to array for multiple links
}

// Helper to determine score (Now just upvotes)
export const getScore = (article: Article) => article.upvotes;
