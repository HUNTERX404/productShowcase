export interface Product {
  id: number;
  name: string;
  description: string;
  price: string;
  image: string;
  features: string[];
}

export interface DrawingStroke {
  x: number;
  y: number;
  color: string;
  size: number;
  isDrawing: boolean;
}

export interface BroadcastMessage {
  type: 'draw' | 'clear' | 'slide-change' | 'color-change';
  payload?: any;
}
