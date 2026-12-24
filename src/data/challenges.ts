import { Challenge } from '../types';
import { DISPLAY_SIZES, TELEPHOTO_CAMERAS, WIRELESS_CHARGING, findById } from './components';

export const CHALLENGES: Challenge[] = [
  {
    id: 'flagship-killer',
    title: 'The $499 Flagship Killer',
    subtitle: 'High speed & stamina on a razor-thin BOM budget',
    difficulty: 'Standard',
    description:
      'Deliver near-flagship speed and a big battery without letting the estimated retail price cross $500.',
    badgeColor: '#0f62fe',
    rules: [
      {
        label: 'Est. Retail Price ≤ $500',
        check: (_c, p) => p.estimatedRetailUsd <= 500,
        actualText: (_c, p) => `$${p.estimatedRetailUsd}`,
      },
      {
        label: 'Performance Score ≥ 70 / 100',
        check: (_c, p) => p.performanceScore >= 70,
        actualText: (_c, p) => `${p.performanceScore}/100`,
      },
      {
        label: 'Battery Capacity ≥ 4800 mAh',
        check: (c) => c.targetBatteryMah >= 4800,
        actualText: (c) => `${c.targetBatteryMah} mAh`,
      },
      {
        label: 'Hardware Feasible (0 Errors)',
        check: (_c, p) => p.isFeasible,
        actualText: (_c, p) => (p.isFeasible ? 'Pass' : 'Conflict'),
      },
    ],
  },
  {
    id: 'pocket-powerhouse',
    title: 'Pocket Powerhouse',
    subtitle: 'One-handed ergonomics without sacrificing endurance',
    difficulty: 'Standard',
    description:
      'Compact phones struggle with internal battery volume. Hit 8.5+ hours of Screen-on-Time under 180g.',
    badgeColor: '#10b981',
    rules: [
      {
        label: 'Display Size ≤ 6.1"',
        check: (c) => findById(DISPLAY_SIZES, c.displaySizeId).inches <= 6.1,
        actualText: (c) => `${findById(DISPLAY_SIZES, c.displaySizeId).inches}"`,
      },
      {
        label: 'Screen-on-Time ≥ 8.5 hrs',
        check: (_c, p) => p.estimatedSotHours >= 8.5,
        actualText: (_c, p) => `${p.estimatedSotHours} hrs`,
      },
      {
        label: 'Total Weight ≤ 180 g',
        check: (_c, p) => p.totalWeightG <= 180,
        actualText: (_c, p) => `${p.totalWeightG} g`,
      },
      {
        label: 'Body Thickness ≤ 8.6 mm',
        check: (_c, p) => p.bodyThicknessMm <= 8.6,
        actualText: (_c, p) => `${p.bodyThicknessMm} mm`,
      },
    ],
  },
  {
    id: 'enthusiast-unicorn',
    title: 'The No-Bump Enthusiast',
    subtitle: 'Flush back + headphone jack + expandable storage',
    difficulty: 'Hard',
    description:
      'Build the ultimate purist smartphone: zero table wobble, wired audio, microSD slot, and real stamina.',
    badgeColor: '#8b5cf6',
    rules: [
      {
        label: 'Camera Bump ≤ 0.6 mm (Flush)',
        check: (_c, p) => p.cameraBumpMm <= 0.6,
        actualText: (_c, p) => `+${p.cameraBumpMm} mm`,
      },
      {
        label: '3.5mm Headphone Jack Included',
        check: (c) => c.hasHeadphoneJack,
        actualText: (c) => (c.hasHeadphoneJack ? 'Included' : 'Missing'),
      },
      {
        label: 'microSDXC Card Slot Included',
        check: (c) => c.hasMicroSd,
        actualText: (c) => (c.hasMicroSd ? 'Included' : 'Missing'),
      },
      {
        label: 'Battery ≥ 4800 mAh & Feasible',
        check: (c, p) => c.targetBatteryMah >= 4800 && p.isFeasible,
        actualText: (c, p) => `${c.targetBatteryMah} mAh${p.isFeasible ? '' : ' (!)'}`,
      },
    ],
  },
  {
    id: 'razor-thin',
    title: 'Razor-Thin Engineering',
    subtitle: 'Sub-7mm profile without ditching wireless charging',
    difficulty: 'Hard',
    description:
      'Spread internal volume smartly to achieve a sub-7.0mm chassis while keeping Qi wireless charging and solid stamina.',
    badgeColor: '#f59e0b',
    rules: [
      {
        label: 'Body Thickness ≤ 7.0 mm',
        check: (_c, p) => p.bodyThicknessMm <= 7.0,
        actualText: (_c, p) => `${p.bodyThicknessMm} mm`,
      },
      {
        label: 'Wireless Charging Included',
        check: (c) => findById(WIRELESS_CHARGING, c.wirelessChargingId).watts > 0,
        actualText: (c) => {
          const w = findById(WIRELESS_CHARGING, c.wirelessChargingId).watts;
          return w > 0 ? `${w}W` : 'None';
        },
      },
      {
        label: 'Battery Capacity ≥ 4200 mAh',
        check: (c) => c.targetBatteryMah >= 4200,
        actualText: (c) => `${c.targetBatteryMah} mAh`,
      },
      {
        label: 'Screen-on-Time ≥ 7.0 hrs',
        check: (_c, p) => p.estimatedSotHours >= 7.0,
        actualText: (_c, p) => `${p.estimatedSotHours} hrs`,
      },
    ],
  },
  {
    id: 'camera-monster',
    title: 'Cinema Camera Monster',
    subtitle: '1-inch optics + periscope zoom with cool sustained thermals',
    difficulty: 'Expert',
    description:
      'Pack flagship 1-inch + periscope optics and high thermal headroom for sustained 4K120 recording under 238g.',
    badgeColor: '#0d9488',
    rules: [
      {
        label: '1-Inch Main Sensor (LYT-900)',
        check: (c) => c.mainCameraId === 'lyt900-1in',
        actualText: (c) => (c.mainCameraId === 'lyt900-1in' ? 'LYT-900' : 'Smaller'),
      },
      {
        label: 'Folded Periscope Telephoto',
        check: (c) => findById(TELEPHOTO_CAMERAS, c.telephotoId).isPeriscope,
        actualText: (c) => findById(TELEPHOTO_CAMERAS, c.telephotoId).zoomLabel,
      },
      {
        label: 'Thermal Headroom ≥ 85%',
        check: (_c, p) => p.thermalHeadroomPct >= 85,
        actualText: (_c, p) => `${p.thermalHeadroomPct}%`,
      },
      {
        label: 'Total Weight ≤ 238 g & Feasible',
        check: (_c, p) => p.totalWeightG <= 238 && p.isFeasible,
        actualText: (_c, p) => `${p.totalWeightG} g`,
      },
    ],
  },
  {
    id: 'budget-champ',
    title: 'Sub-$350 Everyday Champ',
    subtitle: 'Maximize battery endurance on a strict entry budget',
    difficulty: 'Standard',
    description:
      'Every dollar of BOM matters. Deliver all-day battery endurance under 195g at a true budget price point.',
    badgeColor: '#ea580c',
    rules: [
      {
        label: 'Est. Retail Price ≤ $350',
        check: (_c, p) => p.estimatedRetailUsd <= 350,
        actualText: (_c, p) => `$${p.estimatedRetailUsd}`,
      },
      {
        label: 'Screen-on-Time ≥ 8.0 hrs',
        check: (_c, p) => p.estimatedSotHours >= 8.0,
        actualText: (_c, p) => `${p.estimatedSotHours} hrs`,
      },
      {
        label: 'Total Weight ≤ 195 g',
        check: (_c, p) => p.totalWeightG <= 195,
        actualText: (_c, p) => `${p.totalWeightG} g`,
      },
      {
        label: 'Hardware Feasible (0 Errors)',
        check: (_c, p) => p.isFeasible,
        actualText: (_c, p) => (p.isFeasible ? 'Pass' : 'Conflict'),
      },
    ],
  },
];
