export interface PageChunk {
  id: string;
  page: number;
  content: string;
  metadata: {
    source: string;
    pageTitle?: string;
  };
  embedding: number[];
}

export interface Citation {
  page: number;
  confidence: number;
  snippet: string;
  chunkId: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  citations?: Citation[];
}

export type ChromaCollection = {
  name: string;
  id: string;
  metadata: Record<string, any>;
  documents: string[];
  embeddings: number[][];
  metadatas: Record<string, any>[];
};
