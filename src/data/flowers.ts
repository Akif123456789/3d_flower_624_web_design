export type FlowerSilhouette =
  | 'lily'
  | 'lotus'
  | 'sakura'
  | 'dahlia'
  | 'rose'
  | 'orchid'
  | 'sunburst'
  | 'iris'
  | 'hibiscus'
  | 'tulip'
  | 'poppy'
  | 'stargaze';

export type FlowerCategory =
  | 'all'
  | 'favorites'
  | 'lilies'
  | 'lotus-rose'
  | 'sakura'
  | 'orchid-iris'
  | 'starburst'
  | 'cup-wild';

export interface FlowerPalette {
  id: string;
  label: string;
  throat: string;
  mid: string;
  spot: string;
  rim: string;
  secondaryThroat: string;
  secondaryMid: string;
  secondarySpot: string;
  secondaryRim: string;
  glow: string;
  secondaryGlow: string;
  ribbonA: string;
  ribbonB: string;
  stamen: string;
  anther: string;
  stemGreens: [string, string, string, string];
  leafHighlight: string;
  floaterTint: string;
}

export interface FlowerSpec {
  id: string;
  index: number;
  name: string;
  familyLabel: string;
  category: Exclude<FlowerCategory, 'all' | 'favorites'>;
  silhouette: FlowerSilhouette;
  petalCount: number;
  layers: number;
  rotOffset: number;
  hasTwin: boolean;
  seed: number;
  palette: FlowerPalette;
}

export const FLOWER_CATEGORIES: { key: FlowerCategory; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'favorites', label: 'Saved' },
  { key: 'lilies', label: 'Lilies' },
  { key: 'lotus-rose', label: 'Lotus & Rose' },
  { key: 'sakura', label: 'Sakura' },
  { key: 'orchid-iris', label: 'Orchid & Iris' },
  { key: 'starburst', label: 'Starburst' },
  { key: 'cup-wild', label: 'Cup & Wild' },
];

const GREENS_EMERALD: [string, string, string, string] = ['#34D399', '#10B981', '#059669', '#6EE7B7'];
const GREENS_TEAL: [string, string, string, string] = ['#2DD4BF', '#14B8A6', '#0F766E', '#5EEAD4'];
const GREENS_LIME: [string, string, string, string] = ['#65A30D', '#84CC16', '#4D7C0F', '#BEF264'];
const GREENS_SAGE: [string, string, string, string] = ['#4ADE80', '#22C55E', '#15803D', '#86EFAC'];
const GREENS_FOREST: [string, string, string, string] = ['#10B981', '#059669', '#047857', '#34D399'];

const PALETTES: FlowerPalette[] = [
  {
    id: 'stargazer', label: 'Stargazer',
    throat: '#BE185D', mid: '#F472B6', spot: '#831843', rim: '#FCE7F3',
    secondaryThroat: '#E2E8F0', secondaryMid: '#F8FAFC', secondarySpot: '#F472B6', secondaryRim: '#FFFFFF',
    glow: '236, 72, 153', secondaryGlow: '248, 250, 252',
    ribbonA: '#EC4899', ribbonB: '#F9A8D4', stamen: '#FBCFE8', anther: '#FBBF24',
    stemGreens: GREENS_EMERALD, leafHighlight: '#A7F3D0', floaterTint: '#F472B6',
  },
  {
    id: 'moonlit', label: 'Moonlit',
    throat: '#CBD5E1', mid: '#F1F5F9', spot: '#94A3B8', rim: '#FFFFFF',
    secondaryThroat: '#C4B5FD', secondaryMid: '#EDE9FE', secondarySpot: '#8B5CF6', secondaryRim: '#FFFFFF',
    glow: '226, 232, 240', secondaryGlow: '196, 181, 253',
    ribbonA: '#E2E8F0', ribbonB: '#C4B5FD', stamen: '#E2E8F0', anther: '#FDE68A',
    stemGreens: GREENS_EMERALD, leafHighlight: '#D1FAE5', floaterTint: '#E2E8F0',
  },
  {
    id: 'coral', label: 'Coral Dawn',
    throat: '#C2410C', mid: '#FB923C', spot: '#7C2D12', rim: '#FFEDD5',
    secondaryThroat: '#FDA4AF', secondaryMid: '#FFE4E6', secondarySpot: '#E11D48', secondaryRim: '#FFFFFF',
    glow: '249, 115, 22', secondaryGlow: '253, 164, 175',
    ribbonA: '#FB923C', ribbonB: '#FDBA74', stamen: '#FED7AA', anther: '#FACC15',
    stemGreens: GREENS_SAGE, leafHighlight: '#BBF7D0', floaterTint: '#FDBA74',
  },
  {
    id: 'saffron', label: 'Golden Saffron',
    throat: '#B45309', mid: '#FBBF24', spot: '#78350F', rim: '#FEF3C7',
    secondaryThroat: '#FDE68A', secondaryMid: '#FFFBEB', secondarySpot: '#D97706', secondaryRim: '#FFFFFF',
    glow: '245, 158, 11', secondaryGlow: '253, 230, 138',
    ribbonA: '#F59E0B', ribbonB: '#FDE68A', stamen: '#FEF08A', anther: '#EA580C',
    stemGreens: GREENS_LIME, leafHighlight: '#D9F99D', floaterTint: '#FCD34D',
  },
  {
    id: 'violet', label: 'Night Orchid',
    throat: '#6D28D9', mid: '#A78BFA', spot: '#4C1D95', rim: '#EDE9FE',
    secondaryThroat: '#F0ABFC', secondaryMid: '#FAE8FF', secondarySpot: '#A21CAF', secondaryRim: '#FFFFFF',
    glow: '139, 92, 246', secondaryGlow: '232, 121, 249',
    ribbonA: '#A78BFA', ribbonB: '#F0ABFC', stamen: '#DDD6FE', anther: '#FBBF24',
    stemGreens: GREENS_TEAL, leafHighlight: '#99F6E4', floaterTint: '#C4B5FD',
  },
  {
    id: 'cerulean', label: 'Glacier Blue',
    throat: '#0369A1', mid: '#38BDF8', spot: '#0C4A6E', rim: '#E0F2FE',
    secondaryThroat: '#A5F3FC', secondaryMid: '#ECFEFF', secondarySpot: '#0891B2', secondaryRim: '#FFFFFF',
    glow: '56, 189, 248', secondaryGlow: '165, 243, 252',
    ribbonA: '#38BDF8', ribbonB: '#A5F3FC', stamen: '#BAE6FD', anther: '#FDE047',
    stemGreens: GREENS_TEAL, leafHighlight: '#CCFBF1', floaterTint: '#7DD3FC',
  },
  {
    id: 'crimson', label: 'Velvet Crimson',
    throat: '#881337', mid: '#FB7185', spot: '#4C0519', rim: '#FFE4E6',
    secondaryThroat: '#FCA5A5', secondaryMid: '#FEF2F2', secondarySpot: '#991B1B', secondaryRim: '#FFFFFF',
    glow: '244, 63, 94', secondaryGlow: '252, 165, 165',
    ribbonA: '#FB7185', ribbonB: '#FDA4AF', stamen: '#FECDD3', anther: '#FBBF24',
    stemGreens: GREENS_FOREST, leafHighlight: '#6EE7B7', floaterTint: '#FDA4AF',
  },
  {
    id: 'jade', label: 'Emerald Mist',
    throat: '#047857', mid: '#34D399', spot: '#064E3B', rim: '#D1FAE5',
    secondaryThroat: '#99F6E4', secondaryMid: '#F0FDFA', secondarySpot: '#0F766E', secondaryRim: '#FFFFFF',
    glow: '52, 211, 153', secondaryGlow: '153, 246, 228',
    ribbonA: '#34D399', ribbonB: '#99F6E4', stamen: '#A7F3D0', anther: '#FDE047',
    stemGreens: GREENS_FOREST, leafHighlight: '#D1FAE5', floaterTint: '#6EE7B7',
  },
  {
    id: 'blush', label: 'Rose Champagne',
    throat: '#9F1239', mid: '#F9A8D4', spot: '#BE123C', rim: '#FFF1F2',
    secondaryThroat: '#FED7AA', secondaryMid: '#FFF7ED', secondarySpot: '#C2410C', secondaryRim: '#FFFFFF',
    glow: '249, 168, 212', secondaryGlow: '254, 215, 170',
    ribbonA: '#F9A8D4', ribbonB: '#FED7AA', stamen: '#FCE7F3', anther: '#FCD34D',
    stemGreens: GREENS_EMERALD, leafHighlight: '#D1FAE5', floaterTint: '#FBCFE8',
  },
  {
    id: 'indigo', label: 'Astral Indigo',
    throat: '#3730A3', mid: '#818CF8', spot: '#1E1B4B', rim: '#E0E7FF',
    secondaryThroat: '#C7D2FE', secondaryMid: '#EEF2FF', secondarySpot: '#4F46E5', secondaryRim: '#FFFFFF',
    glow: '99, 102, 241', secondaryGlow: '199, 210, 254',
    ribbonA: '#818CF8', ribbonB: '#C7D2FE', stamen: '#C7D2FE', anther: '#FDE047',
    stemGreens: GREENS_TEAL, leafHighlight: '#99F6E4', floaterTint: '#A5B4FC',
  },
  {
    id: 'peach', label: 'Peach Nectar',
    throat: '#EA580C', mid: '#FDBA74', spot: '#9A3412', rim: '#FFF7ED',
    secondaryThroat: '#FBCFE8', secondaryMid: '#FDF2F8', secondarySpot: '#DB2777', secondaryRim: '#FFFFFF',
    glow: '253, 186, 116', secondaryGlow: '251, 207, 232',
    ribbonA: '#FDBA74', ribbonB: '#FBCFE8', stamen: '#FFEDD5', anther: '#FBBF24',
    stemGreens: GREENS_SAGE, leafHighlight: '#BBF7D0', floaterTint: '#FED7AA',
  },
  {
    id: 'lavender', label: 'Lavender Haze',
    throat: '#7E22CE', mid: '#D8B4FE', spot: '#581C87', rim: '#FAF5FF',
    secondaryThroat: '#E9D5FF', secondaryMid: '#FFFFFF', secondarySpot: '#9333EA', secondaryRim: '#FFFFFF',
    glow: '216, 180, 254', secondaryGlow: '233, 213, 255',
    ribbonA: '#D8B4FE', ribbonB: '#C4B5FD', stamen: '#F3E8FF', anther: '#FDE047',
    stemGreens: GREENS_TEAL, leafHighlight: '#CCFBF1', floaterTint: '#E9D5FF',
  },
  {
    id: 'lagoon', label: 'Teal Lagoon',
    throat: '#0F766E', mid: '#2DD4BF', spot: '#134E4A', rim: '#CCFBF1',
    secondaryThroat: '#67E8F9', secondaryMid: '#ECFEFF', secondarySpot: '#0284C7', secondaryRim: '#FFFFFF',
    glow: '45, 212, 191', secondaryGlow: '103, 232, 249',
    ribbonA: '#2DD4BF', ribbonB: '#67E8F9', stamen: '#99F6E4', anther: '#FDE68A',
    stemGreens: GREENS_TEAL, leafHighlight: '#CCFBF1', floaterTint: '#5EEAD4',
  },
  {
    id: 'ruby', label: 'Ruby Ember',
    throat: '#991B1B', mid: '#F87171', spot: '#7F1D1D', rim: '#FEE2E2',
    secondaryThroat: '#FDBA74', secondaryMid: '#FFF7ED', secondarySpot: '#EA580C', secondaryRim: '#FFFFFF',
    glow: '248, 113, 113', secondaryGlow: '253, 186, 116',
    ribbonA: '#EF4444', ribbonB: '#FCA5A5', stamen: '#FECACA', anther: '#FACC15',
    stemGreens: GREENS_FOREST, leafHighlight: '#A7F3D0', floaterTint: '#FCA5A5',
  },
  {
    id: 'silver', label: 'Silver Frost',
    throat: '#64748B', mid: '#CBD5E1', spot: '#334155', rim: '#F8FAFC',
    secondaryThroat: '#93C5FD', secondaryMid: '#EFF6FF', secondarySpot: '#2563EB', secondaryRim: '#FFFFFF',
    glow: '203, 213, 225', secondaryGlow: '147, 197, 253',
    ribbonA: '#CBD5E1', ribbonB: '#93C5FD', stamen: '#F1F5F9', anther: '#FDE68A',
    stemGreens: GREENS_TEAL, leafHighlight: '#E2E8F0', floaterTint: '#E2E8F0',
  },
  {
    id: 'amber', label: 'Amber Honey',
    throat: '#D97706', mid: '#FCD34D', spot: '#92400E', rim: '#FFFBEB',
    secondaryThroat: '#FDBA74', secondaryMid: '#FFF7ED', secondarySpot: '#C2410C', secondaryRim: '#FFFFFF',
    glow: '252, 211, 77', secondaryGlow: '253, 186, 116',
    ribbonA: '#FBBF24', ribbonB: '#FDE68A', stamen: '#FEF3C7', anther: '#D97706',
    stemGreens: GREENS_LIME, leafHighlight: '#ECFCCB', floaterTint: '#FDE68A',
  },
  {
    id: 'plum', label: 'Plum Dusk',
    throat: '#86198F', mid: '#E879F9', spot: '#4A044E', rim: '#FAE8FF',
    secondaryThroat: '#F9A8D4', secondaryMid: '#FDF2F8', secondarySpot: '#BE185D', secondaryRim: '#FFFFFF',
    glow: '232, 121, 249', secondaryGlow: '249, 168, 212',
    ribbonA: '#E879F9', ribbonB: '#F0ABFC', stamen: '#F5D0FE', anther: '#FBBF24',
    stemGreens: GREENS_EMERALD, leafHighlight: '#A7F3D0', floaterTint: '#F0ABFC',
  },
  {
    id: 'cobalt', label: 'Cobalt Sky',
    throat: '#1D4ED8', mid: '#60A5FA', spot: '#1E3A8A', rim: '#DBEAFE',
    secondaryThroat: '#A5F3FC', secondaryMid: '#ECFEFF', secondarySpot: '#0891B2', secondaryRim: '#FFFFFF',
    glow: '96, 165, 250', secondaryGlow: '165, 243, 252',
    ribbonA: '#60A5FA', ribbonB: '#93C5FD', stamen: '#BFDBFE', anther: '#FDE047',
    stemGreens: GREENS_TEAL, leafHighlight: '#BAE6FD', floaterTint: '#93C5FD',
  },
  {
    id: 'wine', label: 'Cherry Wine',
    throat: '#831843', mid: '#F43F5E', spot: '#500724', rim: '#FFE4E6',
    secondaryThroat: '#FBCFE8', secondaryMid: '#FDF2F8', secondarySpot: '#9D174D', secondaryRim: '#FFFFFF',
    glow: '225, 29, 72', secondaryGlow: '251, 207, 232',
    ribbonA: '#F43F5E', ribbonB: '#FDA4AF', stamen: '#FECDD3', anther: '#FCD34D',
    stemGreens: GREENS_FOREST, leafHighlight: '#6EE7B7', floaterTint: '#FB7185',
  },
  {
    id: 'seafoam', label: 'Seafoam Mint',
    throat: '#0D9488', mid: '#6EE7B7', spot: '#115E59', rim: '#ECFDF5',
    secondaryThroat: '#BAE6FD', secondaryMid: '#F0F9FF', secondarySpot: '#0284C7', secondaryRim: '#FFFFFF',
    glow: '110, 231, 183', secondaryGlow: '186, 230, 253',
    ribbonA: '#6EE7B7', ribbonB: '#A7F3D0', stamen: '#D1FAE5', anther: '#FDE68A',
    stemGreens: GREENS_EMERALD, leafHighlight: '#ECFDF5', floaterTint: '#A7F3D0',
  },
  {
    id: 'apricot', label: 'Apricot Glow',
    throat: '#C2410C', mid: '#FB7185', spot: '#7C2D12', rim: '#FFF1F2',
    secondaryThroat: '#FDE68A', secondaryMid: '#FFFBEB', secondarySpot: '#D97706', secondaryRim: '#FFFFFF',
    glow: '251, 113, 133', secondaryGlow: '253, 230, 138',
    ribbonA: '#FB923C', ribbonB: '#FDA4AF', stamen: '#FFEDD5', anther: '#FACC15',
    stemGreens: GREENS_SAGE, leafHighlight: '#DCFCE7', floaterTint: '#FDBA74',
  },
  {
    id: 'periwinkle', label: 'Periwinkle',
    throat: '#4F46E5', mid: '#A5B4FC', spot: '#312E81', rim: '#EEF2FF',
    secondaryThroat: '#DDD6FE', secondaryMid: '#F5F3FF', secondarySpot: '#7C3AED', secondaryRim: '#FFFFFF',
    glow: '165, 180, 252', secondaryGlow: '221, 214, 254',
    ribbonA: '#A5B4FC', ribbonB: '#C7D2FE', stamen: '#E0E7FF', anther: '#FDE68A',
    stemGreens: GREENS_TEAL, leafHighlight: '#CCFBF1', floaterTint: '#C7D2FE',
  },
  {
    id: 'garnet', label: 'Garnet Rose',
    throat: '#9D174D', mid: '#FB7185', spot: '#4C0519', rim: '#FCE7F3',
    secondaryThroat: '#E9D5FF', secondaryMid: '#FAF5FF', secondarySpot: '#7E22CE', secondaryRim: '#FFFFFF',
    glow: '190, 24, 93', secondaryGlow: '233, 213, 255',
    ribbonA: '#F472B6', ribbonB: '#FB7185', stamen: '#FBCFE8', anther: '#FBBF24',
    stemGreens: GREENS_FOREST, leafHighlight: '#A7F3D0', floaterTint: '#F9A8D4',
  },
  {
    id: 'chartreuse', label: 'Chartreuse Dew',
    throat: '#4D7C0F', mid: '#A3E635', spot: '#365314', rim: '#F7FEE7',
    secondaryThroat: '#D9F99D', secondaryMid: '#ECFCCB', secondarySpot: '#65A30D', secondaryRim: '#FFFFFF',
    glow: '163, 230, 53', secondaryGlow: '217, 249, 157',
    ribbonA: '#A3E635', ribbonB: '#BEF264', stamen: '#ECFCCB', anther: '#FACC15',
    stemGreens: GREENS_LIME, leafHighlight: '#ECFCCB', floaterTint: '#BEF264',
  },
  {
    id: 'opal', label: 'Opal Blush',
    throat: '#DB2777', mid: '#FBCFE8', spot: '#831843', rim: '#FFFFFF',
    secondaryThroat: '#A5F3FC', secondaryMid: '#ECFEFF', secondarySpot: '#0891B2', secondaryRim: '#FFFFFF',
    glow: '251, 207, 232', secondaryGlow: '165, 243, 252',
    ribbonA: '#FBCFE8', ribbonB: '#A5F3FC', stamen: '#FDF2F8', anther: '#FDE68A',
    stemGreens: GREENS_EMERALD, leafHighlight: '#D1FAE5', floaterTint: '#FCE7F3',
  },
  {
    id: 'sapphire', label: 'Void Sapphire',
    throat: '#1E40AF', mid: '#38BDF8', spot: '#172554', rim: '#E0F2FE',
    secondaryThroat: '#818CF8', secondaryMid: '#EEF2FF', secondarySpot: '#3730A3', secondaryRim: '#FFFFFF',
    glow: '56, 189, 248', secondaryGlow: '129, 140, 248',
    ribbonA: '#38BDF8', ribbonB: '#818CF8', stamen: '#BAE6FD', anther: '#FDE047',
    stemGreens: GREENS_TEAL, leafHighlight: '#99F6E4', floaterTint: '#7DD3FC',
  },
];

interface SilhouetteConfig {
  silhouette: FlowerSilhouette;
  familyLabel: string;
  category: Exclude<FlowerCategory, 'all' | 'favorites'>;
  petalCount: number;
  layers: number;
  rotOffset: number;
  hasTwin: boolean;
  soloLabel: string;
  twinLabel: string;
}

const SILHOUETTE_CONFIGS: SilhouetteConfig[] = [
  {
    silhouette: 'lily',
    familyLabel: 'Lily',
    category: 'lilies',
    petalCount: 6,
    layers: 1,
    rotOffset: -0.2,
    hasTwin: true,
    twinLabel: 'Lily',
    soloLabel: 'Crown Lily',
  },
  {
    silhouette: 'lotus',
    familyLabel: 'Lotus',
    category: 'lotus-rose',
    petalCount: 8,
    layers: 3,
    rotOffset: 0.1,
    hasTwin: false,
    twinLabel: 'Twin Lotus',
    soloLabel: 'Lotus',
  },
  {
    silhouette: 'sakura',
    familyLabel: 'Sakura',
    category: 'sakura',
    petalCount: 5,
    layers: 1,
    rotOffset: -0.31,
    hasTwin: true,
    twinLabel: 'Sakura',
    soloLabel: 'Blossom',
  },
  {
    silhouette: 'dahlia',
    familyLabel: 'Dahlia',
    category: 'starburst',
    petalCount: 12,
    layers: 3,
    rotOffset: 0,
    hasTwin: false,
    twinLabel: 'Twin Dahlia',
    soloLabel: 'Dahlia',
  },
  {
    silhouette: 'rose',
    familyLabel: 'Rose',
    category: 'lotus-rose',
    petalCount: 7,
    layers: 4,
    rotOffset: 0.25,
    hasTwin: true,
    twinLabel: 'Rose',
    soloLabel: 'Grand Rose',
  },
  {
    silhouette: 'orchid',
    familyLabel: 'Orchid',
    category: 'orchid-iris',
    petalCount: 5,
    layers: 1,
    rotOffset: 0,
    hasTwin: true,
    twinLabel: 'Orchid',
    soloLabel: 'Royal Orchid',
  },
  {
    silhouette: 'sunburst',
    familyLabel: 'Sunburst',
    category: 'starburst',
    petalCount: 16,
    layers: 2,
    rotOffset: 0.08,
    hasTwin: false,
    twinLabel: 'Twin Aster',
    soloLabel: 'Sunburst',
  },
  {
    silhouette: 'iris',
    familyLabel: 'Iris',
    category: 'orchid-iris',
    petalCount: 6,
    layers: 1,
    rotOffset: 0,
    hasTwin: false,
    twinLabel: 'Twin Iris',
    soloLabel: 'Iris',
  },
  {
    silhouette: 'hibiscus',
    familyLabel: 'Hibiscus',
    category: 'sakura',
    petalCount: 5,
    layers: 1,
    rotOffset: 0.12,
    hasTwin: false,
    twinLabel: 'Twin Hibiscus',
    soloLabel: 'Hibiscus',
  },
  {
    silhouette: 'tulip',
    familyLabel: 'Tulip',
    category: 'cup-wild',
    petalCount: 6,
    layers: 2,
    rotOffset: 0,
    hasTwin: true,
    twinLabel: 'Tulip',
    soloLabel: 'Chalice Tulip',
  },
  {
    silhouette: 'poppy',
    familyLabel: 'Poppy',
    category: 'cup-wild',
    petalCount: 4,
    layers: 2,
    rotOffset: 0.38,
    hasTwin: false,
    twinLabel: 'Twin Poppy',
    soloLabel: 'Poppy',
  },
  {
    silhouette: 'stargaze',
    familyLabel: 'Clematis',
    category: 'starburst',
    petalCount: 8,
    layers: 2,
    rotOffset: -0.2,
    hasTwin: true,
    twinLabel: 'Clematis',
    soloLabel: 'Starflower',
  },
];

function buildCatalog(): FlowerSpec[] {
  const list: FlowerSpec[] = [];
  let index = 0;

  // Primary edition (312 blooms: 26 palettes x 12 silhouettes)
  for (let pIdx = 0; pIdx < PALETTES.length; pIdx++) {
    for (let sIdx = 0; sIdx < SILHOUETTE_CONFIGS.length; sIdx++) {
      const cfg = SILHOUETTE_CONFIGS[sIdx];
      const palette = PALETTES[pIdx];
      const isSignature = pIdx === 0 && sIdx === 0;
      const name = isSignature
        ? 'Stargazer Lily'
        : `${palette.label} ${cfg.hasTwin ? cfg.twinLabel : cfg.soloLabel}`;

      list.push({
        id: isSignature ? 'stargazer-lily' : `${palette.id}-${cfg.silhouette}`,
        index,
        name,
        familyLabel: cfg.familyLabel,
        category: cfg.category,
        silhouette: cfg.silhouette,
        petalCount: cfg.petalCount,
        layers: cfg.layers,
        rotOffset: cfg.rotOffset,
        hasTwin: cfg.hasTwin,
        seed: isSignature ? 8843 : 1000 + pIdx * 317 + sIdx * 97 + index * 13,
        palette,
      });
      index += 1;
    }
  }

  // Alternate arrangement edition (312 blooms: Solo <-> Twin with rotated starlight angle -> 624 total)
  for (let pIdx = 0; pIdx < PALETTES.length; pIdx++) {
    for (let sIdx = 0; sIdx < SILHOUETTE_CONFIGS.length; sIdx++) {
      const cfg = SILHOUETTE_CONFIGS[sIdx];
      const palette = PALETTES[pIdx];
      const altTwin = !cfg.hasTwin;
      const name = `${palette.label} ${altTwin ? cfg.twinLabel : cfg.soloLabel}`;

      list.push({
        id: `${palette.id}-${cfg.silhouette}-${altTwin ? 'twin' : 'solo'}`,
        index,
        name,
        familyLabel: cfg.familyLabel,
        category: cfg.category,
        silhouette: cfg.silhouette,
        petalCount: cfg.petalCount,
        layers: cfg.layers,
        rotOffset: cfg.rotOffset + 0.42,
        hasTwin: altTwin,
        seed: 9000 + pIdx * 401 + sIdx * 131 + index * 17,
        palette,
      });
      index += 1;
    }
  }

  return list;
}

export const FLOWERS: FlowerSpec[] = buildCatalog();

export const DEFAULT_FLOWER_ID = 'stargazer-lily';

export function getFlowerById(id: string | null | undefined): FlowerSpec {
  if (!id) return FLOWERS[0];
  return FLOWERS.find((f) => f.id === id) ?? FLOWERS[0];
}
