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
  // Keep PDF.js and its worker as runtime package files instead of bundling the
  // worker into a Next.js server chunk (which breaks the fake-worker import on Vercel).
  const [{ createRequire }, pdfjs] = await Promise.all([
    import('node:module'),
    import('pdfjs-dist/legacy/build/pdf.mjs'),
  ]);
  // import.meta.url can point to a generated .next chunk on Vercel; resolve
  // from the application root so the worker path stays inside node_modules.
  const require = createRequire(`${process.cwd()}/package.json`);
  pdfjs.GlobalWorkerOptions.workerSrc = require.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs');
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(bytes),
    useSystemFonts: true,
  });
  const pdf = await loadingTask.promise;

  try {
    if (pdf.numPages > 100) {
      throw new Error('Este PDF possui mais de 100 páginas. Divida o arquivo em partes menores para análise.');
    }

    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter(Boolean)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (pageText) pages.push(`[PÁGINA ${pageNumber}]\n${pageText}`);
      page.cleanup();
    }

    const text = pages.join('\n\n').slice(0, 80_000);
    if (text.replace(/\s/g, '').length < 40) {
      throw new Error('Não foi possível extrair texto legível deste PDF. Ele pode ser digitalizado como imagem; OCR ainda não está disponível nesta etapa.');
    }
    return { text, pageCount: pdf.numPages };
  } finally {
    await loadingTask.destroy();
  }
}
