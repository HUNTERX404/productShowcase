import { useEffect, useRef, useState } from 'react';
import { DrawingStroke } from '../types';

interface DrawingCanvasProps {
  onDraw: (stroke: DrawingStroke) => void;
  externalStrokes: DrawingStroke[];
  canDraw: boolean;
  color: string;
  onClear: () => void;
  shouldClear: boolean;
}

export function DrawingCanvas({ 
  onDraw, 
  externalStrokes, 
  canDraw, 
  color,
  onClear,
  shouldClear
}: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [context, setContext] = useState<CanvasRenderingContext2D | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    const updateSize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    };
    updateSize();
    window.addEventListener('resize', updateSize);

    setContext(ctx);

    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Clear canvas when shouldClear changes
  useEffect(() => {
    if (shouldClear && context) {
      const canvas = canvasRef.current;
      if (canvas) {
        context.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  }, [shouldClear, context]);

  // Draw external strokes from other users
  useEffect(() => {
    if (!context || externalStrokes.length === 0) return;

    const stroke = externalStrokes[externalStrokes.length - 1];
    
    if (stroke.isDrawing) {
      context.strokeStyle = stroke.color;
      context.lineWidth = stroke.size;
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.lineTo(stroke.x, stroke.y);
      context.stroke();
    } else {
      context.beginPath();
      context.moveTo(stroke.x, stroke.y);
    }
  }, [externalStrokes, context]);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!canDraw || !context) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    setIsDrawing(true);
    context.beginPath();
    context.moveTo(x, y);

    onDraw({ x, y, color, size: 3, isDrawing: false });
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !canDraw || !context) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    context.strokeStyle = color;
    context.lineWidth = 3;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineTo(x, y);
    context.stroke();

    onDraw({ x, y, color, size: 3, isDrawing: true });
  };

  const stopDrawing = () => {
    if (!canDraw) return;
    setIsDrawing(false);
  };

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 w-full h-full ${canDraw ? 'cursor-crosshair pointer-events-auto' : 'pointer-events-none'}`}
      onMouseDown={startDrawing}
      onMouseMove={draw}
      onMouseUp={stopDrawing}
      onMouseLeave={stopDrawing}
      onTouchStart={startDrawing}
      onTouchMove={draw}
      onTouchEnd={stopDrawing}
      style={{ touchAction: canDraw ? 'none' : 'auto' }}
    />
  );
}