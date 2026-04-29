import Chroma from 'chromadb';
import * as pdfParse from 'pdf-parse';
import { pipeline, env } from '@xenova/transformers';
import type { PageChunk, Citation, ChromaCollection } from './types';
import { Ollama } from 'ollama';

// Configure Transformers for browser/WASM
env.allowRemoteModels = false;
env.allowLocalModels = true;

// Initialize Chroma client (SQLite)
let client: Chroma.Client;
let collection: Chroma.Collection;

async function initChroma(): Promise<void> {
  if (!client) {
    client = new Chroma({ path: '/chroma.db' });
    collection = await client.getOrCreateCollection({
      name: 'manuals',
      metadata: { 'hnsw:space': 'cosine' }
    });
  }
}

/** Parse PDF → page-aware chunks */
async function parsePdf(buffer: ArrayBuffer): Promise<PageChunk[]> {
  const data = await pdfParse.default(buffer);
  const pages = data.info.numpages;
  const chunks: PageChunk[] = [];

  // Split text by page
  const pageText = data.text.split('\\n--- Page Break ---\\n');
  
  for (let i = 0; i < Math.min(pageText.length, pages); i++) {
    const content = pageText[i].trim();
    if (content.length > 100) { // Skip empty pages
      chunks.push({
        id: `page-${i + 1}`,
        page: i + 1,
        content,
        metadata: { source: data.info.title || 'manual' },
        embedding: [] // Filled later
      });
    }
  }

  return chunks;
}

/** Embed chunks with ONNX model */
async function embedChunks(chunks: PageChunk[]): Promise<PageChunk[]> {
  const embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
  
  for (const chunk of chunks) {
    const input = [chunk.content];
    const output = await embedder(input, { pooling: 'mean', normalize: true });
    chunk.embedding = Array.from(output.data) as number[];
  }

  return chunks;
}

/** Ingest PDF → Chroma */
export async function ingestManual(file: File): Promise<void> {
  await initChroma();
  
  const buffer = await file.arrayBuffer();
  const chunks = await parsePdf(buffer);
  const embeddedChunks = await embedChunks(chunks);
  
  // Batch upsert
  await collection.add({
    ids: embeddedChunks.map(c => c.id),
    documents: embeddedChunks.map(c => c.content),
    embeddings: embeddedChunks.map(c => c.embedding),
    metadatas: embeddedChunks.map(c => c.metadata)
  });
}

/** Query → citations */
export async function queryManual(query: string, k = 5): Promise<Citation[]> {
  await initChroma();
  
  const embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
  const output = await embedder([query], { pooling: 'mean', normalize: true });
  const queryEmbedding = Array.from(output.data) as number[];
  
  const results = await collection.query({
    queryEmbeddings: [queryEmbedding],
    nResults: k,
    include: ['documents', 'metadatas', 'distances']
  }) as any;
  
  return results.documents[0].map((doc: string, i: number) => ({
    page: parseInt(results.metadatas[0][i].page),
    confidence: 1 - results.distances[0][i], // Convert distance → confidence
    snippet: doc.slice(0, 200) + '...',
    chunkId: results.ids[0][i]
  })).filter(c => c.confidence > 0.3); // Filter low-confidence
}

/** Gemma4 response with citations */
export async function generateResponse(query: string, citations: Citation[]): Promise<string> {
  const ollama = new Ollama({ host: 'http://localhost:11434' });
  
  const context = citations.map(c => 
    `Page ${c.page} (${Math.round(c.confidence * 100)}%): ${c.snippet}`
  ).join('\\n\\n');
  
  const prompt = `CRJ Flight Manual Context:
${context}

User Question: ${query}

Answer concisely using ONLY the context above. Reference page numbers.`;
  
  const response = await ollama.chat({
    model: 'gemma4',
    messages: [{ role: 'user', content: prompt }],
    stream: false,
    options: { temperature: 0.1 }
  });
  
  return response.message.content;
}
