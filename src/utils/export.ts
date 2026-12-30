import { ProjectState } from '../types/circuit';

export function downloadJsonProject(project: ProjectState): void {
  const safeName = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'circuitcraft-project';
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.circuitcraft.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function captureSvgAsPngDataUrl(svgEl: SVGSVGElement | null, width = 960, height = 540): Promise<string | null> {
  if (!svgEl) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const clone = svgEl.cloneNode(true) as SVGSVGElement;
      const vb = svgEl.viewBox.baseVal;
      const w = vb && vb.width ? vb.width : svgEl.clientWidth || width;
      const h = vb && vb.height ? vb.height : svgEl.clientHeight || height;
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', String(w));
      clone.setAttribute('height', String(h));

      // Ensure crisp white background in exported image
      const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      bg.setAttribute('width', '100%');
      bg.setAttribute('height', '100%');
      bg.setAttribute('fill', '#ffffff');
      clone.insertBefore(bg, clone.firstChild);

      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(clone);
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          const scale = Math.min(width / img.width, height / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          ctx.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);
        }
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    } catch {
      resolve(null);
    }
  });
}

export function exportSvgFile(svgEl: SVGSVGElement | null, name: string): void {
  if (!svgEl) return;
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const serializer = new XMLSerializer();
  const data = serializer.serializeToString(clone);
  const blob = new Blob([data], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const safeName = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'circuit';
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.svg`;
  a.click();
  URL.revokeObjectURL(url);
}
