import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  Send,
  Copy,
  Check,
  Code2,
  Trash2,
  Monitor,
  MonitorOff,
  X,
  Settings,
  KeyRound,
  Loader2,
} from 'lucide-react';
import { useCircuitStore } from '../store/useCircuitStore';
import {
  AiSettings,
  callGeminiAssistant,
  loadAiSettings,
  saveAiSettings,
} from '../utils/aiApiClient';
import { generateLocalAssistantReply } from '../utils/assistantEngine';
import { captureSvgAsPngDataUrl } from '../utils/export';

interface AssistantPanelProps {
  svgRef: React.RefObject<SVGSVGElement>;
  screenVideoRef: React.RefObject<HTMLVideoElement>;
  onToggleScreenShare: () => void;
  onCaptureScreenFrame: () => string | null;
}

const QUICK_PROMPTS = [
  'Generate blink code',
  'Button-controlled LED',
  'LDR night light',
  'Check circuit issues',
];

export const AssistantPanel: React.FC<AssistantPanelProps> = ({
  svgRef,
  screenVideoRef,
  onToggleScreenShare,
  onCaptureScreenFrame,
}) => {
  const assistantOpen = useCircuitStore((s) => s.assistantOpen);
  const messages = useCircuitStore((s) => s.messages);
  const components = useCircuitStore((s) => s.components);
  const wires = useCircuitStore((s) => s.wires);
  const simulation = useCircuitStore((s) => s.simulation);
  const isSharingScreen = useCircuitStore((s) => s.isSharingScreen);

  const addMessage = useCircuitStore((s) => s.addMessage);
  const clearMessages = useCircuitStore((s) => s.clearMessages);
  const insertCodeIntoArduino = useCircuitStore((s) => s.insertCodeIntoArduino);

  const [input, setInput] = useState('');
  const [pendingSnapshot, setPendingSnapshot] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [insertedId, setInsertedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiSettings, setAiSettings] = useState<AiSettings>(() => loadAiSettings());
  const [draftKey, setDraftKey] = useState(() => loadAiSettings().apiKey);
  const [draftModel, setDraftModel] = useState(() => loadAiSettings().model);

  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, pendingSnapshot, isLoading]);

  if (!assistantOpen) return null;

  const hasApiKey = aiSettings.apiKey.trim().length > 0;

  const handleSaveSettings = () => {
    const trimmed = draftKey.trim();
    const next: AiSettings = {
      apiKey: trimmed,
      model: draftModel.trim() || 'gemini-3.5-flash-lite',
    };
    setAiSettings(next);
    saveAiSettings(next);
    setSettingsOpen(false);
    addMessage({
      role: 'assistant',
      content: trimmed
        ? `Gemini AI active (${next.model}). Your API key is saved privately in this browser's localStorage.`
        : 'API key cleared. Switched back to Local Mode.',
    });
  };

  const handleClearKey = () => {
    const next: AiSettings = { apiKey: '', model: draftModel.trim() || 'gemini-3.5-flash-lite' };
    setDraftKey('');
    setAiSettings(next);
    saveAiSettings(next);
  };

  const handleCaptureSnapshot = async () => {
    if (isSharingScreen) {
      const frame = onCaptureScreenFrame();
      if (frame) {
        setPendingSnapshot(frame);
        return;
      }
    }
    const svgSnap = await captureSvgAsPngDataUrl(svgRef.current);
    if (svgSnap) setPendingSnapshot(svgSnap);
  };

  const handleSend = async (overridePrompt?: string) => {
    if (isLoading) return;
    const text = (overridePrompt ?? input).trim();
    if (!text && !pendingSnapshot) return;

    const snap = pendingSnapshot;
    const finalPrompt = text || 'Analyze this circuit snapshot and generate ready-to-use Arduino/C++ code.';

    addMessage({
      role: 'user',
      content: finalPrompt,
      snapshotDataUrl: snap ?? undefined,
    });
    setInput('');
    setPendingSnapshot(null);

    if (hasApiKey) {
      setIsLoading(true);
      try {
        const reply = await callGeminiAssistant(
          aiSettings,
          finalPrompt,
          components,
          wires,
          simulation,
          snap,
        );
        addMessage({
          role: 'assistant',
          content: reply.content,
          codeBlock: reply.codeBlock,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to reach Gemini API.';
        addMessage({
          role: 'assistant',
          content: `API Error: ${message}\n\nCheck your API key in Settings or clear it to fall back to Local Mode.`,
        });
      } finally {
        setIsLoading(false);
      }
      return;
    }

    const reply = generateLocalAssistantReply(
      finalPrompt,
      components,
      wires,
      simulation,
      Boolean(snap),
    );
    addMessage({
      role: 'assistant',
      content: reply.content,
      codeBlock: reply.codeBlock,
    });
  };

  const handleCopy = (id: string, code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
  };

  const handleInsert = (id: string, code: string) => {
    const ok = insertCodeIntoArduino(code);
    if (ok) {
      setInsertedId(id);
      setTimeout(() => setInsertedId((prev) => (prev === id ? null : prev)), 1800);
    } else {
      addMessage({
        role: 'assistant',
        content: 'No Arduino Uno found on the canvas. Drag an Arduino Uno R3 onto the workspace first, then click Insert again.',
      });
    }
  };

  return (
    <aside className="w-[340px] shrink-0 bg-slate-50 border-l border-slate-200 flex flex-col h-full">
      {/* Header */}
      <div className="h-10 px-3 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 min-w-0">
          <Code2 className="w-4 h-4 text-teal-700 shrink-0" />
          <span className="truncate">Circuit Assistant</span>
          <span
            className={`text-[9.5px] font-medium px-1.5 py-0.5 rounded-full border shrink-0 ${
              hasApiKey
                ? 'bg-teal-50 text-teal-800 border-teal-200'
                : 'bg-slate-100 text-slate-500 border-slate-200'
            }`}
          >
            {hasApiKey ? 'Gemini AI' : 'Local'}
          </span>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setSettingsOpen((v) => !v)}
            title="Configure Gemini API key"
            className={`p-1 rounded transition-colors ${
              settingsOpen
                ? 'bg-teal-50 text-teal-800'
                : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={clearMessages}
            title="Clear conversation"
            className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Collapsible API Key Settings */}
      {settingsOpen && (
        <div className="max-h-56 overflow-y-auto p-3 bg-white border-b border-slate-200 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
              <KeyRound className="w-3.5 h-3.5 text-teal-700" />
              Gemini API Settings
            </span>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="p-0.5 text-slate-400 hover:text-slate-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[10.5px] text-slate-500 leading-snug">
            Stored only in your browser&apos;s localStorage. Leave empty to use built-in Local Mode.
          </p>
          <div className="space-y-1.5">
            <input
              type="password"
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSaveSettings();
                }
              }}
              placeholder="Paste Gemini API key (AIza...)"
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md outline-none focus:border-teal-600 font-mono text-slate-800"
            />
            <select
              value={draftModel}
              onChange={(e) => setDraftModel(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md outline-none focus:border-teal-600 text-slate-800"
            >
              <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Recommended)</option>
              <option value="gemini-2.5-flash-lite">gemini-2.5-flash-lite</option>
              <option value="gemini-2.0-flash">gemini-2.0-flash</option>
            </select>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleClearKey}
              className="text-[11px] font-medium text-slate-500 hover:text-red-600"
            >
              Clear key
            </button>
            <button
              type="button"
              onClick={handleSaveSettings}
              className="inline-flex items-center gap-1 px-4 py-1.5 rounded-md bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              OK / Save
            </button>
          </div>
        </div>
      )}

      {/* Live screen share preview */}
      {isSharingScreen && (
        <div className="p-2 bg-white border-b border-slate-200">
          <div className="flex items-center justify-between text-[11px] mb-1.5">
            <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              Live screen share active
            </span>
            <button
              type="button"
              onClick={onToggleScreenShare}
              className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800"
            >
              <MonitorOff className="w-3 h-3" />
              Stop
            </button>
          </div>
          <div className="relative rounded border border-slate-200 overflow-hidden bg-slate-900">
            <video
              ref={screenVideoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-32 object-contain"
            />
          </div>
        </div>
      )}

      {/* Hidden video mount fallback when not sharing so ref stays clean */}
      {!isSharingScreen && <video ref={screenVideoRef} className="hidden" muted playsInline />}

      {/* Messages (always-visible vertical scrollbar) */}
      <div className="flex-1 min-h-0 overflow-y-scroll p-3 space-y-3">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[95%] rounded-md px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap border ${
                msg.role === 'user'
                  ? 'bg-teal-700 text-white border-teal-800'
                  : 'bg-white text-slate-800 border-slate-200'
              }`}
            >
              {msg.snapshotDataUrl && (
                <img
                  src={msg.snapshotDataUrl}
                  alt="Circuit snapshot"
                  className="w-full rounded border border-white/20 mb-2 bg-white"
                />
              )}
              <div>{msg.content}</div>
            </div>

            {msg.codeBlock && (
              <div className="w-full mt-1.5 rounded-md border border-slate-200 bg-white overflow-hidden">
                <div className="px-2.5 py-1.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-700 truncate">
                    {msg.codeBlock.title}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.codeBlock!.code)}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-teal-700" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          Copy
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInsert(msg.id, msg.codeBlock!.code)}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium text-white bg-teal-700 rounded hover:bg-teal-800"
                    >
                      {insertedId === msg.id ? 'Inserted' : 'Insert'}
                    </button>
                  </div>
                </div>
                <pre className="p-2.5 text-[11px] font-mono text-slate-800 overflow-x-auto leading-relaxed">
                  {msg.codeBlock.code}
                </pre>
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-slate-500 bg-white border border-slate-200 rounded-md px-3 py-2 w-fit">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-700" />
            <span>Thinking...</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick actions */}
      <div className="px-3 pt-2 pb-1 flex flex-wrap gap-1 border-t border-slate-200 bg-white">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={isLoading}
            onClick={() => void handleSend(q)}
            className="text-[10px] font-medium px-2 py-1 rounded bg-slate-100 text-slate-700 hover:bg-teal-50 hover:text-teal-800 border border-slate-200 transition-colors disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Composer */}
      <div className="p-2.5 bg-white">
        {pendingSnapshot && (
          <div className="relative inline-block mb-2 border border-slate-200 rounded overflow-hidden">
            <img src={pendingSnapshot} alt="Pending snapshot" className="h-16 object-contain bg-white" />
            <button
              type="button"
              onClick={() => setPendingSnapshot(null)}
              className="absolute top-0.5 right-0.5 p-0.5 bg-slate-900/70 text-white rounded"
              title="Remove snapshot"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        <div className="flex items-end gap-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void handleCaptureSnapshot()}
              title={isSharingScreen ? 'Capture frame from live screen share' : 'Capture canvas snapshot'}
              className="p-2 rounded-md border border-slate-200 text-slate-600 hover:text-teal-800 hover:bg-slate-50 transition-colors"
            >
              <Camera className="w-4 h-4" />
            </button>
            {!isSharingScreen && (
              <button
                type="button"
                onClick={onToggleScreenShare}
                title="Start screen share"
                className="p-2 rounded-md border border-slate-200 text-slate-600 hover:text-teal-800 hover:bg-slate-50 transition-colors"
              >
                <Monitor className="w-4 h-4" />
              </button>
            )}
          </div>

          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder={hasApiKey ? 'Ask Gemini AI anything...' : 'Ask for Arduino code or checks...'}
            className="flex-1 resize-none text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2 outline-none focus:border-teal-600 text-slate-900 placeholder:text-slate-400"
          />

          <button
            type="button"
            disabled={isLoading}
            onClick={() => void handleSend()}
            className="p-2 rounded-md bg-teal-700 text-white hover:bg-teal-800 transition-colors disabled:opacity-50"
            title="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
