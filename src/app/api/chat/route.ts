import { NextRequest, NextResponse } from 'next/server';
import { queryManual, generateResponse } from '@/lib/rag';

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();
    
    if (!query || typeof query !== 'string') {
      return NextResponse.json({ error: 'Query required' }, { status: 400 });
    }

    const citations = await queryManual(query);
    const response = await generateResponse(query, citations);

    return NextResponse.json({
      response,
      citations,
    });
  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json({ 
      error: 'RAG pipeline failed',
      citations: [],
      response: ''
    }, { status: 500 });
  }
}
