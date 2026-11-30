import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';

const CROP_SIZE = 400;
const OUTPUT_SIZE = 512;

type Point = { x: number; y: number };
type Props = { file: File; onApply: (file: File) => void; onCancel: () => void };

function imageSize(image: HTMLImageElement, zoom: number, rotation: number) {
  const sideways = rotation % 180 !== 0;
  const width = sideways ? image.naturalHeight : image.naturalWidth;
  const height = sideways ? image.naturalWidth : image.naturalHeight;
  const scale = Math.max(CROP_SIZE / width, CROP_SIZE / height) * zoom;
  return { width: width * scale, height: height * scale, scale };
}

function limitPosition(point: Point, image: HTMLImageElement, zoom: number, rotation: number): Point {
  const size = imageSize(image, zoom, rotation);
  return {
    x: Math.max((CROP_SIZE - size.width) / 2, Math.min((size.width - CROP_SIZE) / 2, point.x)),
    y: Math.max((CROP_SIZE - size.height) / 2, Math.min((size.height - CROP_SIZE) / 2, point.y)),
  };
}

function paintImage(context: CanvasRenderingContext2D, image: HTMLImageElement, zoom: number, position: Point, rotation: number) {
  const { scale } = imageSize(image, zoom, rotation);
  context.save();
  context.translate(CROP_SIZE / 2 + position.x, CROP_SIZE / 2 + position.y);
  context.rotate(rotation * Math.PI / 180);
  context.drawImage(image, -image.naturalWidth * scale / 2, -image.naturalHeight * scale / 2, image.naturalWidth * scale, image.naturalHeight * scale);
  context.restore();
}

export default function AvatarCropper({ file, onApply, onCancel }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dragRef = useRef<{ pointerId: number; x: number; y: number; position: Point } | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [position, setPosition] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const source = new Image();
    source.onload = () => { setImage(source); setPosition({ x: 0, y: 0 }); setZoom(1); setRotation(0); setError(''); };
    source.onerror = () => setError('Не вдалося відкрити зображення. Спробуйте інший файл.');
    source.src = url;
    return () => { source.onload = null; source.onerror = null; URL.revokeObjectURL(url); };
  }, [file]);

  useEffect(() => {
    if (!image || !canvasRef.current) return;
    const context = canvasRef.current.getContext('2d');
    if (!context) return;
    context.clearRect(0, 0, CROP_SIZE, CROP_SIZE);
    paintImage(context, image, zoom, position, rotation);
  }, [image, zoom, position, rotation]);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        onCancel();
        return;
      }
      if (event.key !== 'Tab') return;
      const dialog = closeRef.current?.closest('.avatar-editor');
      if (!dialog) return;
      const controls = Array.from(dialog.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), [tabindex="0"]'));
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }
    window.addEventListener('keydown', handleKeyDown, true);
    return () => { window.removeEventListener('keydown', handleKeyDown, true); previousFocus?.focus(); };
  }, [onCancel]);

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!image) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, position };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!image || !drag || drag.pointerId !== event.pointerId) return;
    const width = event.currentTarget.getBoundingClientRect().width;
    if (!width) return;
    setPosition(limitPosition({
      x: drag.position.x + (event.clientX - drag.x) * CROP_SIZE / width,
      y: drag.position.y + (event.clientY - drag.y) * CROP_SIZE / width,
    }, image, zoom, rotation));
  }

  function handlePointerEnd(event: PointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function handleCropKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!image) return;
    const step = event.shiftKey ? 24 : 8;
    const movement: Record<string, Point> = {
      ArrowLeft: { x: -step, y: 0 }, ArrowRight: { x: step, y: 0 },
      ArrowUp: { x: 0, y: -step }, ArrowDown: { x: 0, y: step },
    };
    const delta = movement[event.key];
    if (!delta) return;
    event.preventDefault();
    setPosition((current) => limitPosition({ x: current.x + delta.x, y: current.y + delta.y }, image, zoom, rotation));
  }

  async function applyCrop() {
    if (!image) return;
    setWorking(true);
    setError('');
    try {
      const output = document.createElement('canvas');
      output.width = OUTPUT_SIZE;
      output.height = OUTPUT_SIZE;
      const context = output.getContext('2d');
      if (!context) throw new Error('Не вдалося підготувати фото.');
      const ratio = OUTPUT_SIZE / CROP_SIZE;
      context.scale(ratio, ratio);
      paintImage(context, image, zoom, position, rotation);
      const blob = await new Promise<Blob>((resolve, reject) => output.toBlob((result) => result ? resolve(result) : reject(new Error('Не вдалося обрізати фото.')), 'image/png'));
      onApply(new File([blob], 'avatar.png', { type: 'image/png' }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не вдалося обрізати фото.');
    } finally { setWorking(false); }
  }

  return createPortal(<div className="avatar-editor-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
    <section className="avatar-editor" role="dialog" aria-modal="true" aria-labelledby="avatar-editor-title">
      <button ref={closeRef} className="avatar-editor-close" type="button" aria-label="Закрити редактор" onClick={onCancel}>×</button>
      <h2 id="avatar-editor-title">Налаштуйте аватар</h2>
      <p>Перетягніть фото, щоб вибрати кадр. Круг показує, як його бачитимуть інші.{file.type === 'image/gif' && ' Після кадрування GIF стане статичним.'}</p>
      <div className="avatar-editor-stage" role="group" aria-label="Область кадрування. Перетягніть фото або скористайтеся клавішами зі стрілками." tabIndex={0} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerEnd} onPointerCancel={handlePointerEnd} onKeyDown={handleCropKeyDown}>
        <canvas ref={canvasRef} width={CROP_SIZE} height={CROP_SIZE} aria-hidden="true" />
        <span className="avatar-editor-mask" aria-hidden="true" />
        {!image && <span className="avatar-editor-loading">Завантажуємо фото…</span>}
      </div>
      <label className="avatar-editor-zoom">Масштаб <input type="range" min="1" max="3" step="0.01" value={zoom} disabled={!image} onChange={(event) => { const next = Number(event.target.value); setZoom(next); if (image) setPosition((current) => limitPosition(current, image, next, rotation)); }} /><span>{Math.round(zoom * 100)}%</span></label>
      <div className="avatar-editor-tools"><button type="button" disabled={!image} onClick={() => { const next = (rotation + 90) % 360; setRotation(next); if (image) setPosition((current) => limitPosition(current, image, zoom, next)); }}>↻ Повернути на 90°</button><button type="button" disabled={!image} onClick={() => { setZoom(1); setRotation(0); setPosition({ x: 0, y: 0 }); }}>Скинути</button></div>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <div className="avatar-editor-actions"><button type="button" onClick={onCancel}>Скасувати</button><button type="button" disabled={!image || working} onClick={applyCrop}>{working ? 'Обробляємо…' : 'Застосувати'}</button></div>
    </section>
  </div>, document.body);
}
