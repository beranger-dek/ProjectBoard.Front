export interface CardColorPreset {
  id: string;
  label: string;
  background: string;
  text: string;
  backgroundDark: string;
  textDark: string;
}

export const CARD_COLOR_PRESETS: CardColorPreset[] = [
  { id: 'none',    label: 'Slate',    background: '#dfe3ea', text: '#2b3444', backgroundDark: '#262b36', textDark: '#cfd6e4' },
  { id: 'red',     label: 'Crimson',  background: '#f8cfd4', text: '#7a1024', backgroundDark: '#3d1620', textDark: '#f0899b' },
  { id: 'orange',  label: 'Amber',    background: '#fbdba0', text: '#7a4a06', backgroundDark: '#402b08', textDark: '#f0b854' },
  { id: 'yellow',  label: 'Gold',     background: '#f6e58a', text: '#6b5703', backgroundDark: '#3a3008', textDark: '#e8cf5a' },
  { id: 'green',   label: 'Emerald',  background: '#b7e8c6', text: '#0f5c2c', backgroundDark: '#123524', textDark: '#5fe0a0' },
  { id: 'teal',    label: 'Jade',     background: '#b0e8e0', text: '#0a5c53', backgroundDark: '#0f3733', textDark: '#4fd9cb' },
  { id: 'blue',    label: 'Sapphire', background: '#b9d4f8', text: '#10356e', backgroundDark: '#15263f', textDark: '#7fb0f5' },
  { id: 'purple',  label: 'Violet',   background: '#d6bff5', text: '#4a1278', backgroundDark: '#2a1540', textDark: '#c892f5' },
  { id: 'pink',    label: 'Magenta',  background: '#f6bfe0', text: '#7a1150', backgroundDark: '#3a1430', textDark: '#f08ac4' },
  { id: 'navy',    label: 'Navy',     background: '#c3cdf0', text: '#16205e', backgroundDark: '#171c38', textDark: '#8f9cf0' },
];