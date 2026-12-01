export type LightPattern = 'tree' | 'twinkle' | 'wave' | 'chase';

export type PaletteId = 'classic' | 'frost' | 'candlelight';

export interface StarPalette {
  id: PaletteId;
  label: string;
  colors: string[];
  auroraPrimary: string;
  auroraSecondary: string;
}

export const STAR_PALETTES: Record<PaletteId, StarPalette> = {
  classic: {
    id: 'classic',
    label: 'Classic Noël',
    colors: [
      '#EF4444', // Crimson Holly Red
      '#10B981', // Evergreen Emerald
      '#FACC15', // Bethlehem Gold
      '#38BDF8', // Winter Ice Blue
      '#FB7185', // Berry Rose
      '#F8FAFC', // Frost White
    ],
    auroraPrimary: 'rgba(16, 185, 129, 0.14)',
    auroraSecondary: 'rgba(239, 68, 68, 0.09)',
  },
  frost: {
    id: 'frost',
    label: 'Winter Frost',
    colors: [
      '#38BDF8', // Ice Sapphire
      '#34D399', // Northern Pine
      '#E2E8F0', // Silver Frost
      '#FDE047', // Starlight Gold
      '#818CF8', // Midnight Indigo
      '#F8FAFC', // Pure Snow
    ],
    auroraPrimary: 'rgba(56, 189, 248, 0.16)',
    auroraSecondary: 'rgba(52, 211, 153, 0.12)',
  },
  candlelight: {
    id: 'candlelight',
    label: 'Candlelight',
    colors: [
      '#F59E0B', // Warm Amber
      '#FACC15', // Gilded Gold
      '#EF4444', // Hearth Crimson
      '#FDBA74', // Peach Glow
      '#34D399', // Mistletoe Green
      '#FEF3C7', // Warm Ivory
    ],
    auroraPrimary: 'rgba(245, 158, 11, 0.13)',
    auroraSecondary: 'rgba(239, 68, 68, 0.10)',
  },
};

export const PATTERN_OPTIONS: Array<{ id: LightPattern; label: string }> = [
  { id: 'tree', label: 'Tree Sky' },
  { id: 'twinkle', label: 'Twinkle' },
  { id: 'wave', label: 'Color Wave' },
  { id: 'chase', label: 'Festive Chase' },
];
