import { CircuitComponent, SimulationSnapshot, Wire } from '../types/circuit';
import { AssistantReply } from './assistantEngine';

export const AI_SETTINGS_STORAGE_KEY = 'circuitcraft_ai_settings_v1';

export interface AiSettings {
  apiKey: string;
  model: string;
}

export const DEFAULT_AI_SETTINGS: AiSettings = {
  apiKey: '',
  model: 'gemini-3.5-flash-lite',
};

export function loadAiSettings(): AiSettings {
  if (typeof window === 'undefined') return DEFAULT_AI_SETTINGS;
  try {
    const raw = window.localStorage.getItem(AI_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_AI_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AiSettings>;
    const savedModel = typeof parsed.model === 'string' && parsed.model ? parsed.model : 'gemini-3.5-flash-lite';
    // Automatically migrate retired gemini-2.5-flash default
    const model = savedModel === 'gemini-2.5-flash' ? 'gemini-3.5-flash-lite' : savedModel;
    return {
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      model,
    };
  } catch {
    return DEFAULT_AI_SETTINGS;
  }
}

export function saveAiSettings(settings: AiSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AI_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

function buildCircuitContext(
  components: CircuitComponent[],
  wires: Wire[],
  snapshot: SimulationSnapshot,
): string {
  const compLines = components.map(
    (c) => `- ${c.label} (${c.type}) props=${JSON.stringify(c.props)}`,
  );
  const wireLines = wires.map(
    (w) => `- ${w.from.componentId}.${w.from.pinId} <-> ${w.to.componentId}.${w.to.pinId} (${w.color})`,
  );
  const diagLines = snapshot.diagnostics.map((d) => `- [${d.level}] ${d.message}`);

  return [
    `Components (${components.length}):`,
    compLines.length ? compLines.join('\n') : '(none)',
    '',
    `Wires (${wires.length}):`,
    wireLines.length ? wireLines.join('\n') : '(none)',
    '',
    `Simulation running: ${snapshot.running} (t=${snapshot.time.toFixed(1)}s)`,
    diagLines.length ? `Diagnostics:\n${diagLines.join('\n')}` : 'Diagnostics: none',
  ].join('\n');
}

function extractFirstCodeBlock(text: string): {
  cleanedText: string;
  codeBlock?: AssistantReply['codeBlock'];
} {
  const regex = /```(?:cpp|c\+\+|ino|arduino|c|txt)?\s*\n([\s\S]*?)```/i;
  const match = text.match(regex);
  if (!match) {
    return { cleanedText: text.trim() };
  }
  const code = match[1].trim();
  const cleanedText = text.replace(match[0], '').trim() || 'Here is the generated code for your circuit:';
  return {
    cleanedText,
    codeBlock: {
      language: 'cpp',
      title: 'Generated Arduino / C++ Code',
      code,
    },
  };
}

export async function callGeminiAssistant(
  settings: AiSettings,
  prompt: string,
  components: CircuitComponent[],
  wires: Wire[],
  snapshot: SimulationSnapshot,
  snapshotDataUrl?: string | null,
): Promise<AssistantReply> {
  const apiKey = settings.apiKey.trim();
  const model = settings.model.trim() || 'gemini-3.5-flash-lite';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const systemInstruction = [
    'You are CircuitCraft Assistant, an expert electronics & Arduino engineer embedded inside a browser-based circuit simulator.',
    'Analyze the live netlist and any attached screenshot/canvas image carefully.',
    'When generating Arduino/C++ code, provide ONE clean ready-to-use ```cpp fenced code block tailored to the exact wired pins.',
    'Keep explanations concise, practical, and beginner-friendly.',
  ].join(' ');

  const parts: Array<{ text: string } | { inline_data: { mime_type: string; data: string } }> = [
    {
      text: `${systemInstruction}\n\nLive Circuit State:\n${buildCircuitContext(components, wires, snapshot)}\n\nUser Request:\n${prompt}`,
    },
  ];

  if (snapshotDataUrl && snapshotDataUrl.startsWith('data:image/')) {
    const commaIdx = snapshotDataUrl.indexOf(',');
    if (commaIdx > -1) {
      const meta = snapshotDataUrl.slice(5, commaIdx);
      const mimeType = meta.split(';')[0] || 'image/png';
      const base64Data = snapshotDataUrl.slice(commaIdx + 1);
      parts.push({
        inline_data: {
          mime_type: mimeType,
          data: base64Data,
        },
      });
    }
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.3,
      },
    }),
  });

  if (!res.ok) {
    let errMsg = `Gemini API error (${res.status})`;
    try {
      const errJson = (await res.json()) as { error?: { message?: string } };
      if (errJson?.error?.message) errMsg = errJson.error.message;
    } catch {
      // keep default error message
    }
    throw new Error(errMsg);
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };

  const rawText =
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('\n')
      .trim() || 'No response received from Gemini API.';

  const { cleanedText, codeBlock } = extractFirstCodeBlock(rawText);
  return {
    content: cleanedText,
    codeBlock,
  };
}
