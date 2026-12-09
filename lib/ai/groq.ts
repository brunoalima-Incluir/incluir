export const GROQ_MODEL = 'openai/gpt-oss-20b';
export const GROQ_PROVIDER = 'GroqCloud';

type GroqMessage = { role: 'system' | 'user' | 'assistant'; content: string };

export async function groqChatCompletion(
  messages: GroqMessage[],
  maxTokens = 4000,
  temperature = 0.2,
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error('A chave GROQ_API_KEY não está configurada no ambiente da Vercel.');

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages,
      max_tokens: maxTokens,
      temperature,
      stream: false,
    }),
    signal: AbortSignal.timeout(52_000),
  });

  const payload = await response.json().catch(() => null) as {
    choices?: Array<{ message?: { content?: string | null } }>;
    error?: { message?: string };
  } | null;

  if (!response.ok) {
    if (response.status === 401) throw new Error('A Groq recusou a chave API. Confira GROQ_API_KEY nas variáveis da Vercel.');
    if (response.status === 429) throw new Error('O limite gratuito de uso da Groq foi atingido. Aguarde a renovação do limite e tente novamente.');
    throw new Error(payload?.error?.message || `A Groq retornou um erro (${response.status}).`);
  }

  const text = payload?.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('A Groq não retornou uma resposta de texto.');
  return text;
}

export async function extractPdfText(bytes: Uint8Array): Promise<{ text: string; pageCount: number }> {
  // pdf-parse v2 manages its PDF.js worker for Node/Vercel; avoid manually
  // resolving PDF.js worker files from Next.js server chunks.
  const { PDFParse } = await import('pdf-parse');
  const parser = new PDFParse({ data: bytes });

  try {
    const result = await parser.getText() as {
      text: string;
      total: number;
      pages?: Array<{ num?: number; text?: string }>;
    };

    if (result.total > 100) {
      throw new Error('Este PDF possui mais de 100 páginas. Divida o arquivo em partes menores para análise.');
    }

    const pages = (result.pages ?? [])
      .map((page, index) => {
        const pageText = (page.text ?? '').replace(/\\s+/g, ' ').trim();
        return pageText ? `[PÁGINA ${page.num ?? index + 1}]\\n${pageText}` : '';
      })
      .filter(Boolean);

    const text = (pages.length ? pages.join('\\n\\n') : result.text)
      .slice(0, 80_000)
      .trim();

    if (text.replace(/\\s/g, '').length < 40) {
      throw new Error('Não foi possível extrair texto legível deste PDF. Ele pode ser digitalizado como imagem; OCR ainda não está disponível nesta etapa.');
    }

    return { text, pageCount: result.total };
  } finally {
    await parser.destroy();
  }
}
