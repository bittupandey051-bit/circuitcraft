import { ProjectState } from '../types/circuit';

interface FilePickerOptions {
  suggestedName?: string;
  types?: Array<{ description: string; accept: Record<string, string[]> }>;
}

interface FsWindow extends Window {
  showOpenFilePicker?: (options?: FilePickerOptions) => Promise<FileSystemFileHandle[]>;
  showSaveFilePicker?: (options?: FilePickerOptions) => Promise<FileSystemFileHandle>;
}

let activeFileHandle: FileSystemFileHandle | null = null;

export function getActiveFileName(): string | null {
  return activeFileHandle ? activeFileHandle.name : null;
}

export function clearActiveFileHandle(): void {
  activeFileHandle = null;
}

function makeSafeFilename(name: string): string {
  const safe = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${safe || 'circuitcraft-project'}.circuitcraft.json`;
}

/**
 * Save project directly to the local file system using File System Access API.
 * Falls back to browser download if unsupported.
 */
export async function saveProjectToDisk(
  project: ProjectState,
  saveAs = false,
): Promise<string | null> {
  const w = window as FsWindow;
  const content = JSON.stringify(project, null, 2);

  if (w.showSaveFilePicker) {
    try {
      let handle = saveAs ? null : activeFileHandle;
      if (!handle) {
        handle = await w.showSaveFilePicker({
          suggestedName: makeSafeFilename(project.name),
          types: [
            {
              description: 'CircuitCraft Project (*.circuitcraft.json)',
              accept: { 'application/json': ['.json'] },
            },
          ],
        });
        activeFileHandle = handle;
      }
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      return handle.name;
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') return null;
    }
  }

  // Fallback download
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = makeSafeFilename(project.name);
  a.click();
  URL.revokeObjectURL(url);
  return makeSafeFilename(project.name);
}

/**
 * Open a CircuitCraft project file from the local file system.
 */
export async function openProjectFromDisk(): Promise<{ project: ProjectState; fileName: string } | null> {
  const w = window as FsWindow;

  if (w.showOpenFilePicker) {
    try {
      const [handle] = await w.showOpenFilePicker({
        types: [
          {
            description: 'CircuitCraft Project (*.json)',
            accept: { 'application/json': ['.json'] },
          },
        ],
      });
      const file = await handle.getFile();
      const text = await file.text();
      const parsed = JSON.parse(text) as ProjectState;
      if (parsed && Array.isArray(parsed.components) && Array.isArray(parsed.wires)) {
        activeFileHandle = handle;
        return { project: parsed, fileName: handle.name };
      }
      return null;
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') return null;
      return null;
    }
  }

  // Fallback hidden file input
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as ProjectState;
        if (parsed && Array.isArray(parsed.components) && Array.isArray(parsed.wires)) {
          resolve({ project: parsed, fileName: file.name });
        } else {
          resolve(null);
        }
      } catch {
        resolve(null);
      }
    };
    input.click();
  });
}
