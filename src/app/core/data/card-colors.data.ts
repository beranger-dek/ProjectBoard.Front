export interface CardColorPreset {
  id: string;
  label: string;
  background: string;
  text: string;
}

export const CARD_COLOR_PRESETS: CardColorPreset[] = [
  { id: 'none',   label: 'Default', background: '#ffffff', text: '#222222' },
  { id: 'red',    label: 'Red',     background: '#fde2e2', text: '#8a1f1f' },
  { id: 'orange', label: 'Orange',  background: '#fde8cf', text: '#8a4c0f' },
  { id: 'yellow', label: 'Yellow',  background: '#fdf6cf', text: '#7a6a0f' },
  { id: 'green',  label: 'Green',   background: '#dcf3e0', text: '#1e6b2e' },
  { id: 'teal',   label: 'Teal',    background: '#d7f2ef', text: '#0f6b62' },
  { id: 'blue',   label: 'Blue',    background: '#dbe8fd', text: '#1c4c8a' },
  { id: 'purple', label: 'Purple',  background: '#ead9fb', text: '#5b1f8a' },
  { id: 'pink',   label: 'Pink',    background: '#fbdcec', text: '#8a1f5e' },
  { id: 'gray',   label: 'Gray',    background: '#e6e7e9', text: '#3a3c40' },
];