import { Check } from 'lucide-react';

interface ColorPickerProps {
  selectedColor: string;
  onColorChange: (color: string) => void;
  disabled?: boolean;
}

const colors = [
  { name: 'Red', value: '#ef4444' },
  { name: 'Orange', value: '#f97316' },
  { name: 'Yellow', value: '#eab308' },
  { name: 'Green', value: '#22c55e' },
  { name: 'Blue', value: '#3b82f6' },
  { name: 'Purple', value: '#a855f7' },
  { name: 'Pink', value: '#ec4899' },
  { name: 'White', value: '#ffffff' },
];

export function ColorPicker({ selectedColor, onColorChange, disabled }: ColorPickerProps) {
  return (
    <div className="flex gap-2">
      {colors.map((color) => (
        <button
          key={color.value}
          onClick={() => !disabled && onColorChange(color.value)}
          disabled={disabled}
          className={`w-8 h-8 rounded-full border-2 transition-all ${
            selectedColor === color.value 
              ? 'border-slate-800 scale-110' 
              : 'border-slate-300 hover:scale-105'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          style={{ backgroundColor: color.value }}
          title={color.name}
        >
          {selectedColor === color.value && (
            <Check 
              className="w-4 h-4 mx-auto" 
              style={{ color: color.value === '#ffffff' ? '#000000' : '#ffffff' }}
            />
          )}
        </button>
      ))}
    </div>
  );
}
