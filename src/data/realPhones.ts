import { ComputedPhone, PhoneConfig, PhoneRadarScores, RealPhoneSpec } from '../types';
import {
  DISPLAY_SIZES,
  EXTRA_CAMERAS,
  FRAMES,
  TELEPHOTO_CAMERAS,
  WIRELESS_CHARGING,
  findById,
} from './components';

export const REAL_PHONES: RealPhoneSpec[] = [
  // === APPLE (17 / 17e / Air / 18 Pro / 18 Pro Max) ===
  {
    id: 'iphone-17e',
    name: 'iPhone 17e',
    brand: 'Apple',
    year: 2026,
    priceUsd: 599,
    screenInches: 6.1,
    thicknessMm: 7.8,
    cameraBumpMm: 2.2,
    weightG: 169,
    batteryMah: 4005,
    perfTier: 93,
    cameraScore: 76,
    hasWireless: true,
    hasTelephoto: false,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Compact 6.1" entry iPhone pairing Apple A19 silicon and 4005mAh battery with a single 48MP camera.',
  },
  {
    id: 'iphone-17',
    name: 'iPhone 17',
    brand: 'Apple',
    year: 2025,
    priceUsd: 799,
    screenInches: 6.3,
    thicknessMm: 7.95,
    cameraBumpMm: 3.0,
    weightG: 177,
    batteryMah: 3692,
    perfTier: 95,
    cameraScore: 102,
    hasWireless: true,
    hasTelephoto: false,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Mainstream 6.3" 120Hz ProMotion iPhone with dual 48MP cameras, A19 chip & MagSafe.',
  },
  {
    id: 'iphone-air',
    name: 'iPhone Air',
    brand: 'Apple',
    year: 2025,
    priceUsd: 999,
    screenInches: 6.55,
    thicknessMm: 5.6,
    cameraBumpMm: 3.6,
    weightG: 155,
    batteryMah: 2950,
    perfTier: 97,
    cameraScore: 86,
    hasWireless: true,
    hasTelephoto: false,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'titanium',
    summary: 'Razor-thin 5.6mm Titanium showcase trading camera count & battery capacity for featherweight thinness.',
  },
  {
    id: 'iphone-18-pro',
    name: 'iPhone 18 Pro',
    brand: 'Apple',
    year: 2026,
    priceUsd: 1099,
    screenInches: 6.3,
    thicknessMm: 8.4,
    cameraBumpMm: 4.1,
    weightG: 206,
    batteryMah: 4250,
    perfTier: 99,
    cameraScore: 140,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: true,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'titanium',
    summary: 'Compact 6.3" 2nm A20 Pro flagship with variable-aperture main camera, 5x tetraprism & vapor chamber.',
  },
  {
    id: 'iphone-18-pro-max',
    name: 'iPhone 18 Pro Max',
    brand: 'Apple',
    year: 2026,
    priceUsd: 1299,
    screenInches: 6.9,
    thicknessMm: 8.75,
    cameraBumpMm: 4.2,
    weightG: 249,
    batteryMah: 5391,
    perfTier: 100,
    cameraScore: 144,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: true,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'titanium',
    summary: '6.9" A20 Pro endurance titan packing a 5391mAh cell, vapor chamber & Pro Fusion triple optics.',
  },

  // === SAMSUNG (Galaxy A26 / A36 / A56 / S25 Edge / S26 / S26+ / S26 Ultra) ===
  {
    id: 'galaxy-a26',
    name: 'Galaxy A26 5G',
    brand: 'Samsung',
    year: 2025,
    priceUsd: 299,
    screenInches: 6.7,
    thicknessMm: 7.7,
    cameraBumpMm: 1.8,
    weightG: 200,
    batteryMah: 5000,
    perfTier: 44,
    cameraScore: 56,
    hasWireless: false,
    hasTelephoto: false,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: true,
    frameMaterial: 'polycarbonate',
    summary: 'Budget 6.7" 120Hz AMOLED everyday phone with 5000mAh battery, IP67 & microSD expansion.',
  },
  {
    id: 'galaxy-a36',
    name: 'Galaxy A36 5G',
    brand: 'Samsung',
    year: 2025,
    priceUsd: 399,
    screenInches: 6.7,
    thicknessMm: 7.4,
    cameraBumpMm: 1.9,
    weightG: 195,
    batteryMah: 5000,
    perfTier: 52,
    cameraScore: 68,
    hasWireless: false,
    hasTelephoto: false,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'polycarbonate',
    summary: 'Slim 7.4mm Snapdragon 6 Gen 3 midrange staple with 5000mAh cell and 45W charging.',
  },
  {
    id: 'galaxy-a56',
    name: 'Galaxy A56 5G',
    brand: 'Samsung',
    year: 2025,
    priceUsd: 499,
    screenInches: 6.7,
    thicknessMm: 7.4,
    cameraBumpMm: 2.0,
    weightG: 198,
    batteryMah: 5000,
    perfTier: 66,
    cameraScore: 78,
    hasWireless: false,
    hasTelephoto: false,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Sleek brushed-aluminum midranger with 120Hz AMOLED, 5000mAh battery & 6 years of updates.',
  },
  {
    id: 'galaxy-s25-edge',
    name: 'Galaxy S25 Edge',
    brand: 'Samsung',
    year: 2025,
    priceUsd: 1099,
    screenInches: 6.7,
    thicknessMm: 5.8,
    cameraBumpMm: 3.4,
    weightG: 163,
    batteryMah: 3900,
    perfTier: 96,
    cameraScore: 112,
    hasWireless: true,
    hasTelephoto: false,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'titanium',
    summary: 'Ultra-thin 5.8mm Titanium showcase squeezing a 200MP main sensor into a 163g shell.',
  },
  {
    id: 'galaxy-s26',
    name: 'Galaxy S26',
    brand: 'Samsung',
    year: 2026,
    priceUsd: 799,
    screenInches: 6.3,
    thicknessMm: 7.2,
    cameraBumpMm: 2.1,
    weightG: 167,
    batteryMah: 4300,
    perfTier: 98,
    cameraScore: 108,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Featherweight 167g compact 6.3" aluminum flagship with 4300mAh cell & 3x optical telephoto.',
  },
  {
    id: 'galaxy-s26-plus',
    name: 'Galaxy S26+',
    brand: 'Samsung',
    year: 2026,
    priceUsd: 999,
    screenInches: 6.7,
    thicknessMm: 7.3,
    cameraBumpMm: 2.1,
    weightG: 190,
    batteryMah: 4900,
    perfTier: 98,
    cameraScore: 112,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Slim 7.3mm large-screen QHD+ flagship balancing 4900mAh endurance with a sleek 190g chassis.',
  },
  {
    id: 'galaxy-s26-ultra',
    name: 'Galaxy S26 Ultra',
    brand: 'Samsung',
    year: 2026,
    priceUsd: 1299,
    screenInches: 6.9,
    thicknessMm: 7.9,
    cameraBumpMm: 2.9,
    weightG: 214,
    batteryMah: 5000,
    perfTier: 100,
    cameraScore: 145,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: true,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'titanium',
    summary: 'Refined 7.9mm Titanium 6.9" powerhouse with 200MP main, 5x periscope & Privacy Display.',
  },

  // === GOOGLE PIXEL (10a / 10 / 10 Pro / 10 Pro XL) ===
  {
    id: 'pixel-10a',
    name: 'Pixel 10a',
    brand: 'Google',
    year: 2026,
    priceUsd: 499,
    screenInches: 6.3,
    thicknessMm: 8.9,
    cameraBumpMm: 0.4,
    weightG: 186,
    batteryMah: 5100,
    perfTier: 76,
    cameraScore: 80,
    hasWireless: true,
    hasTelephoto: false,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Virtually flush no-bump back, 5100mAh battery, Qi charging & clean $499 midrange value.',
  },
  {
    id: 'pixel-10',
    name: 'Pixel 10',
    brand: 'Google',
    year: 2025,
    priceUsd: 799,
    screenInches: 6.3,
    thicknessMm: 8.5,
    cameraBumpMm: 3.1,
    weightG: 202,
    batteryMah: 4970,
    perfTier: 82,
    cameraScore: 122,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: true,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Tensor G5 3nm flagship bringing a triple-lens camera visor & Qi2 magnets to the base Pixel.',
  },
  {
    id: 'pixel-10-pro',
    name: 'Pixel 10 Pro',
    brand: 'Google',
    year: 2025,
    priceUsd: 999,
    screenInches: 6.3,
    thicknessMm: 8.5,
    cameraBumpMm: 3.4,
    weightG: 207,
    batteryMah: 4870,
    perfTier: 84,
    cameraScore: 138,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: true,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Compact 6.3" Tensor G5 Pro visor with 3300-nit LTPO OLED, 5x periscope, IR temp sensor & Qi2.',
  },
  {
    id: 'pixel-10-pro-xl',
    name: 'Pixel 10 Pro XL',
    brand: 'Google',
    year: 2025,
    priceUsd: 1199,
    screenInches: 6.8,
    thicknessMm: 8.5,
    cameraBumpMm: 3.4,
    weightG: 226,
    batteryMah: 5200,
    perfTier: 84,
    cameraScore: 140,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: true,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Large 6.8" full-visor computational photography flagship with 5200mAh cell & Qi2 wireless.',
  },

  // === ONEPLUS (Nord 5 / 15R / 15) ===
  {
    id: 'oneplus-nord-5',
    name: 'OnePlus Nord 5',
    brand: 'OnePlus',
    year: 2025,
    priceUsd: 449,
    screenInches: 6.74,
    thicknessMm: 8.1,
    cameraBumpMm: 2.1,
    weightG: 199,
    batteryMah: 5800,
    perfTier: 74,
    cameraScore: 76,
    hasWireless: false,
    hasTelephoto: false,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Fast midrange metal-frame performer with 5800mAh Si/C cell and 80W wired charging.',
  },
  {
    id: 'oneplus-15r',
    name: 'OnePlus 15R',
    brand: 'OnePlus',
    year: 2026,
    priceUsd: 599,
    screenInches: 6.78,
    thicknessMm: 8.0,
    cameraBumpMm: 2.5,
    weightG: 205,
    batteryMah: 6500,
    perfTier: 92,
    cameraScore: 98,
    hasWireless: false,
    hasTelephoto: true,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Flagship-killer value packing a 6500mAh Si/C battery and top silicon by skipping wireless.',
  },
  {
    id: 'oneplus-15',
    name: 'OnePlus 15',
    brand: 'OnePlus',
    year: 2026,
    priceUsd: 899,
    screenInches: 6.78,
    thicknessMm: 8.1,
    cameraBumpMm: 3.2,
    weightG: 213,
    batteryMah: 7300,
    perfTier: 100,
    cameraScore: 134,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: true,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: '7300mAh Silicon NanoStack endurance monster with 165Hz AMOLED, SD 8 Elite Gen 5 & 50W Qi.',
  },

  // === XIAOMI / REDMI / POCO ===
  {
    id: 'redmi-note-15-pro',
    name: 'Redmi Note 15 Pro 5G',
    brand: 'Xiaomi',
    year: 2026,
    priceUsd: 349,
    screenInches: 6.83,
    thicknessMm: 8.2,
    cameraBumpMm: 2.2,
    weightG: 198,
    batteryMah: 6580,
    perfTier: 58,
    cameraScore: 82,
    hasWireless: false,
    hasTelephoto: false,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'polycarbonate',
    summary: 'Budget endurance juggernaut with a 6580mAh battery, bright AMOLED & 200MP main sensor.',
  },
  {
    id: 'poco-f7-pro',
    name: 'Poco F7 Pro',
    brand: 'Xiaomi',
    year: 2025,
    priceUsd: 479,
    screenInches: 6.67,
    thicknessMm: 8.1,
    cameraBumpMm: 2.1,
    weightG: 206,
    batteryMah: 6000,
    perfTier: 91,
    cameraScore: 80,
    hasWireless: false,
    hasTelephoto: false,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Maximum silicon speed and 6000mAh battery under $500 by trimming telephoto & wireless.',
  },
  {
    id: 'xiaomi-17',
    name: 'Xiaomi 17',
    brand: 'Xiaomi',
    year: 2026,
    priceUsd: 799,
    screenInches: 6.36,
    thicknessMm: 8.1,
    cameraBumpMm: 2.9,
    weightG: 191,
    batteryMah: 5600,
    perfTier: 99,
    cameraScore: 126,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Compact 6.36" flagship packing 5600mAh Silicon-Carbon endurance & Leica triple 50MP optics.',
  },
  {
    id: 'xiaomi-17-pro',
    name: 'Xiaomi 17 Pro',
    brand: 'Xiaomi',
    year: 2026,
    priceUsd: 999,
    screenInches: 6.73,
    thicknessMm: 8.3,
    cameraBumpMm: 3.8,
    weightG: 210,
    batteryMah: 6100,
    perfTier: 100,
    cameraScore: 140,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: true,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Flagship 6.73" Leica triple-camera powerhouse with 5x periscope & 6100mAh Si/C cell.',
  },
  {
    id: 'xiaomi-17-ultra',
    name: 'Xiaomi 17 Ultra',
    brand: 'Xiaomi',
    year: 2026,
    priceUsd: 1399,
    screenInches: 6.9,
    thicknessMm: 8.3,
    cameraBumpMm: 4.9,
    weightG: 219,
    batteryMah: 6000,
    perfTier: 100,
    cameraScore: 150,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: true,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Uncompromising 1-inch + 200MP Leica periscope circular-deco monster with 6000mAh Si/C battery.',
  },

  // === NOTHING / CMF (CMF Phone 2 Pro / 3a / 3a Pro / Phone 3) ===
  {
    id: 'cmf-phone-2-pro',
    name: 'CMF Phone 2 Pro',
    brand: 'Nothing',
    year: 2025,
    priceUsd: 279,
    screenInches: 6.77,
    thicknessMm: 7.8,
    cameraBumpMm: 1.9,
    weightG: 185,
    batteryMah: 5000,
    perfTier: 50,
    cameraScore: 72,
    hasWireless: false,
    hasTelephoto: true,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: true,
    frameMaterial: 'polycarbonate',
    summary: 'Sub-$300 modular industrial standout with 2x telephoto, microSD slot & exposed screws.',
  },
  {
    id: 'nothing-phone-3a',
    name: 'Nothing Phone (3a)',
    brand: 'Nothing',
    year: 2025,
    priceUsd: 379,
    screenInches: 6.77,
    thicknessMm: 8.35,
    cameraBumpMm: 2.3,
    weightG: 201,
    batteryMah: 5000,
    perfTier: 62,
    cameraScore: 84,
    hasWireless: false,
    hasTelephoto: true,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'polycarbonate',
    summary: 'Iconic transparent Glyph midrange design adding a 2x optical telephoto under $400.',
  },
  {
    id: 'nothing-phone-3a-pro',
    name: 'Nothing Phone (3a) Pro',
    brand: 'Nothing',
    year: 2025,
    priceUsd: 459,
    screenInches: 6.77,
    thicknessMm: 8.39,
    cameraBumpMm: 3.3,
    weightG: 211,
    batteryMah: 5000,
    perfTier: 65,
    cameraScore: 104,
    hasWireless: false,
    hasTelephoto: true,
    hasPeriscope: true,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Transparent Glyph midrange standout bringing a real 50MP periscope zoom lens under $500.',
  },
  {
    id: 'nothing-phone-3',
    name: 'Nothing Phone (3)',
    brand: 'Nothing',
    year: 2025,
    priceUsd: 799,
    screenInches: 6.67,
    thicknessMm: 8.4,
    cameraBumpMm: 3.1,
    weightG: 206,
    batteryMah: 5150,
    perfTier: 88,
    cameraScore: 126,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: true,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Flagship transparent Glyph Matrix centerpiece with triple 50MP optics, IP68 & Qi wireless.',
  },

  // === SONY XPERIA (10 VII / 1 VIII) ===
  {
    id: 'xperia-10-vii',
    name: 'Xperia 10 VII',
    brand: 'Sony',
    year: 2025,
    priceUsd: 429,
    screenInches: 6.1,
    thicknessMm: 8.3,
    cameraBumpMm: 1.5,
    weightG: 166,
    batteryMah: 5000,
    perfTier: 48,
    cameraScore: 64,
    hasWireless: false,
    hasTelephoto: false,
    hasPeriscope: false,
    hasHeadphoneJack: true,
    hasMicroSd: true,
    frameMaterial: 'polycarbonate',
    summary: 'Featherweight 166g compact purist phone keeping a 3.5mm jack, microSD slot & 5000mAh cell.',
  },
  {
    id: 'xperia-1-viii',
    name: 'Xperia 1 VIII',
    brand: 'Sony',
    year: 2026,
    priceUsd: 1399,
    screenInches: 6.5,
    thicknessMm: 8.2,
    cameraBumpMm: 2.9,
    weightG: 194,
    batteryMah: 5000,
    perfTier: 99,
    cameraScore: 134,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: true,
    hasHeadphoneJack: true,
    hasMicroSd: true,
    frameMaterial: 'aluminum',
    summary: 'Unicorn flagship keeping a 3.5mm Hi-Fi jack, 2TB microSD, front-facing stereo & optical zoom.',
  },

  // === VIVO, OPPO, HONOR, MOTOROLA, ASUS, FAIRPHONE ===
  {
    id: 'vivo-x300-pro',
    name: 'Vivo X300 Pro',
    brand: 'Vivo',
    year: 2026,
    priceUsd: 1149,
    screenInches: 6.78,
    thicknessMm: 8.2,
    cameraBumpMm: 4.5,
    weightG: 222,
    batteryMah: 6510,
    perfTier: 99,
    cameraScore: 148,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: true,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Zeiss APO 200MP periscope & Dimensity 9500 flagship backed by a 6510mAh Si/C cell.',
  },
  {
    id: 'oppo-find-x9-pro',
    name: 'Oppo Find X9 Pro',
    brand: 'Oppo',
    year: 2026,
    priceUsd: 1199,
    screenInches: 6.78,
    thicknessMm: 8.2,
    cameraBumpMm: 3.9,
    weightG: 216,
    batteryMah: 7000,
    perfTier: 99,
    cameraScore: 144,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: true,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Ultra-high-capacity 7000mAh Silicon-Carbon flagship with Hasselblad periscope optics & IP69.',
  },
  {
    id: 'honor-magic-8-pro',
    name: 'Honor Magic 8 Pro',
    brand: 'Honor',
    year: 2026,
    priceUsd: 1199,
    screenInches: 6.71,
    thicknessMm: 8.4,
    cameraBumpMm: 4.1,
    weightG: 220,
    batteryMah: 6500,
    perfTier: 100,
    cameraScore: 144,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: true,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'IP69K flagship combining 3D Face ID pill, 200MP periscope & 6500mAh Si/C fast charging.',
  },
  {
    id: 'moto-g-power-2026',
    name: 'Moto G Power (2026)',
    brand: 'Motorola',
    year: 2026,
    priceUsd: 299,
    screenInches: 6.7,
    thicknessMm: 8.5,
    cameraBumpMm: 1.4,
    weightG: 199,
    batteryMah: 5200,
    perfTier: 42,
    cameraScore: 54,
    hasWireless: true,
    hasTelephoto: false,
    hasPeriscope: false,
    hasHeadphoneJack: true,
    hasMicroSd: true,
    frameMaterial: 'polycarbonate',
    summary: 'Ultra-practical sub-$300 workhorse with 3.5mm jack, microSD, vegan leather & Qi wireless.',
  },
  {
    id: 'motorola-edge-60-pro',
    name: 'Motorola Edge 60 Pro',
    brand: 'Motorola',
    year: 2025,
    priceUsd: 649,
    screenInches: 6.7,
    thicknessMm: 8.2,
    cameraBumpMm: 2.3,
    weightG: 186,
    batteryMah: 6000,
    perfTier: 78,
    cameraScore: 104,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Featherweight 186g MIL-STD-810H curved p-OLED phone packing a 6000mAh Si/C cell & 3x tele.',
  },
  {
    id: 'asus-zenfone-12-ultra',
    name: 'Zenfone 12 Ultra',
    brand: 'Asus',
    year: 2025,
    priceUsd: 1099,
    screenInches: 6.78,
    thicknessMm: 8.9,
    cameraBumpMm: 2.8,
    weightG: 220,
    batteryMah: 5500,
    perfTier: 98,
    cameraScore: 118,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: false,
    hasHeadphoneJack: true,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: 'Enthusiast 144Hz Snapdragon 8 Elite flagship keeping a 3.5mm jack & 6-axis gimbal camera.',
  },
  {
    id: 'asus-rog-phone-9-pro',
    name: 'ROG Phone 9 Pro',
    brand: 'Asus',
    year: 2025,
    priceUsd: 1199,
    screenInches: 6.78,
    thicknessMm: 8.9,
    cameraBumpMm: 2.6,
    weightG: 227,
    batteryMah: 5800,
    perfTier: 100,
    cameraScore: 110,
    hasWireless: true,
    hasTelephoto: true,
    hasPeriscope: false,
    hasHeadphoneJack: true,
    hasMicroSd: false,
    frameMaterial: 'aluminum',
    summary: '185Hz thermal-king gaming phone with oversized vapor chamber, 5800mAh cell & 3.5mm jack.',
  },
  {
    id: 'fairphone-6',
    name: 'Fairphone 6',
    brand: 'Fairphone',
    year: 2025,
    priceUsd: 649,
    screenInches: 6.31,
    thicknessMm: 9.6,
    cameraBumpMm: 1.4,
    weightG: 193,
    batteryMah: 4415,
    perfTier: 66,
    cameraScore: 76,
    hasWireless: false,
    hasTelephoto: false,
    hasPeriscope: false,
    hasHeadphoneJack: false,
    hasMicroSd: true,
    frameMaterial: 'aluminum',
    summary: 'Modular user-repairable 6.31" phone with user-swappable battery, microSD & recycled alloy.',
  },
];

export interface PhoneMatchResult {
  phone: RealPhoneSpec;
  matchPercent: number;
  matches: string[];
  differences: string[];
}

export function getAmazonUkBuyUrl(phone: RealPhoneSpec): string {
  const nameLower = phone.name.toLowerCase();
  const brandLower = phone.brand.toLowerCase();
  const hasBrand =
    nameLower.includes(brandLower) ||
    (brandLower === 'apple' && nameLower.includes('iphone')) ||
    (brandLower === 'google' && nameLower.includes('pixel')) ||
    (brandLower === 'samsung' && nameLower.includes('galaxy')) ||
    (brandLower === 'motorola' && nameLower.includes('moto'));
  const query = hasBrand ? `${phone.name} smartphone` : `${phone.brand} ${phone.name} smartphone`;
  return `https://www.amazon.co.uk/s?k=${encodeURIComponent(query)}`;
}

/**
 * Estimates 0–100 5-axis radar polygon scores for a real-world smartphone
 * calibrated on the exact same scale as PhoneCAD's ComputedPhone.radarScores.
 */
export function estimateRealPhoneScores(phone: RealPhoneSpec): PhoneRadarScores {
  // Performance: real flagship/midrange silicon tier (thin phones lose a touch of sustained cooling)
  const slimThrottle = phone.thicknessMm < 6.2 ? -6 : 0;
  const performance = Math.max(20, Math.min(100, Math.round(phone.perfTier + slimThrottle)));

  // Camera: calibrated to PhoneCAD's 0..145 optics scale
  const camera = Math.max(20, Math.min(100, Math.round((phone.cameraScore / 145) * 100)));

  // Display: tier estimated from price, flagship status & brand panel class
  let display = 68;
  if (phone.priceUsd >= 1050) display = 96;
  else if (phone.priceUsd >= 780) display = 90;
  else if (phone.priceUsd >= 550) display = 82;
  else if (phone.priceUsd >= 380) display = 74;
  else display = 64;
  if (phone.id === 'iphone-17e') display = 72; // 60Hz OLED
  if (phone.id === 'galaxy-s26-ultra' || phone.id === 'iphone-18-pro-max' || phone.id === 'oneplus-15') {
    display = 98;
  }

  // Value: strictly inverse to retail price (matches PhoneCAD value formula!)
  const value = Math.max(12, Math.min(98, Math.round(118 - (phone.priceUsd / 1450) * 100)));

  // Battery: estimated endurance from mAh adjusted for screen size & chip efficiency
  const effFactor = phone.brand === 'Apple' ? 1.24 : phone.perfTier >= 90 ? 1.04 : 1.0;
  const sizeLoad = 0.85 + (phone.screenInches - 5.8) * 0.22;
  const estSot = ((phone.batteryMah * 3.88) / 1000) * effFactor / (1.85 * sizeLoad);
  const battery = Math.max(24, Math.min(100, Math.round(((estSot - 2.6) / 7.8) * 100)));

  return { performance, camera, display, value, battery };
}

const SINGLE_CAM_IDS = new Set(['iphone-17e', 'iphone-air']);
const TRIPLE_NO_TELE_IDS = new Set([
  'galaxy-a26',
  'galaxy-a36',
  'galaxy-a56',
  'redmi-note-15-pro',
]);
const QUAD_CAM_IDS = new Set(['galaxy-s26-ultra', 'xiaomi-17-ultra']);

function getRealPhoneCameraProfile(phone: RealPhoneSpec): {
  cameraCount: 1 | 2 | 3 | 4;
  hasUltrawide: boolean;
  hasTelephoto: boolean;
  hasPeriscope: boolean;
  hasMacroFiller: boolean;
} {
  if (SINGLE_CAM_IDS.has(phone.id)) {
    return {
      cameraCount: 1,
      hasUltrawide: false,
      hasTelephoto: false,
      hasPeriscope: false,
      hasMacroFiller: false,
    };
  }
  if (QUAD_CAM_IDS.has(phone.id)) {
    return {
      cameraCount: 4,
      hasUltrawide: true,
      hasTelephoto: true,
      hasPeriscope: true,
      hasMacroFiller: false,
    };
  }
  if (TRIPLE_NO_TELE_IDS.has(phone.id)) {
    return {
      cameraCount: 3,
      hasUltrawide: true,
      hasTelephoto: false,
      hasPeriscope: false,
      hasMacroFiller: true,
    };
  }
  if (phone.hasTelephoto) {
    return {
      cameraCount: 3,
      hasUltrawide: true,
      hasTelephoto: true,
      hasPeriscope: phone.hasPeriscope,
      hasMacroFiller: false,
    };
  }
  return {
    cameraCount: 2,
    hasUltrawide: true,
    hasTelephoto: false,
    hasPeriscope: false,
    hasMacroFiller: false,
  };
}

export function findClosestRealPhones(
  config: PhoneConfig,
  computed: ComputedPhone,
  topN = 4
): PhoneMatchResult[] {
  const displaySize = findById(DISPLAY_SIZES, config.displaySizeId);
  const frame = findById(FRAMES, config.frameId);
  const tele = findById(TELEPHOTO_CAMERAS, config.telephotoId);
  const extraCam = findById(EXTRA_CAMERAS, config.extraCameraId);
  const wireless = findById(WIRELESS_CHARGING, config.wirelessChargingId);

  const userFrameMat: 'polycarbonate' | 'aluminum' | 'titanium' =
    frame.id === 'titanium-g5' ? 'titanium' : 'aluminum';

  const userHasWireless = wireless.watts > 0;
  const userHasUw = config.ultrawideId !== 'uw-none';
  const userHasExtraTele =
    config.extraCameraId === 'extra-2x-portrait' ||
    config.extraCameraId === 'extra-3x-tele' ||
    config.extraCameraId === 'extra-10x-peri';
  const userHasExtraFiller =
    config.extraCameraId === 'extra-2mp-macro' ||
    config.extraCameraId === 'extra-2mp-depth';
  const userHasTele = tele.widthMm > 0 || userHasExtraTele;
  const userHasPeriscope = tele.isPeriscope || extraCam.isPeriscope;
  const userHasDualTele = tele.widthMm > 0 && userHasExtraTele;
  const userCameraCount =
    1 +
    (userHasUw ? 1 : 0) +
    (tele.widthMm > 0 ? 1 : 0) +
    (extraCam.widthMm > 0 ? 1 : 0);

  const userHasFaceId = config.frontCameraCutout === 'dynamic-pill';
  const userHasAppleChip = config.socId === 'a20-pro' || config.socId === 'a19';
  const userHasAppleProChip = config.socId === 'a20-pro';
  const userHasTensor = config.socId === 'tensor-g4';
  const userHasGlyph = config.glyphStyle !== 'none';
  const userHasTransparent = config.backMaterialId === 'transparent-glass';
  const userHasVisor = config.cameraLayout === 'pill-visor';
  const userHasRearScreen = config.cameraLayout === 'rear-screen';
  const userHasCircularCam = config.cameraLayout === 'circular-deco';
  const userHasQuadCam = userCameraCount === 4;

  const scored = REAL_PHONES.map((phone) => {
    const isApple = phone.brand === 'Apple';
    const isPixel = phone.brand === 'Google';
    const isNothing = phone.brand === 'Nothing';
    const isSamsungUltra = phone.id === 'galaxy-s26-ultra';
    const isXiaomiUltra = phone.id === 'xiaomi-17-ultra';
    const isSony = phone.brand === 'Sony';
    const isHonorFaceId = phone.id === 'honor-magic-8-pro';
    const phoneCam = getRealPhoneCameraProfile(phone);

    // Weighted similarity penalties (0 = identical, higher = farther)
    const screenDiff = Math.abs(displaySize.inches - phone.screenInches) / 1.1; // 0..1
    const priceDiff = Math.abs(computed.estimatedRetailUsd - phone.priceUsd) / 900;
    const thickDiff = Math.abs(computed.bodyThicknessMm - phone.thicknessMm) / 3.5;
    const bumpDiff = Math.abs(computed.cameraBumpMm - phone.cameraBumpMm) / 4.5;
    const weightDiff = Math.abs(computed.totalWeightG - phone.weightG) / 75;
    const battDiff = Math.abs(config.targetBatteryMah - phone.batteryMah) / 2800;
    const perfDiff = Math.abs(computed.performanceScore - phone.perfTier) / 60;
    const camDiff = Math.abs(computed.cameraScore - phone.cameraScore) / 95;

    const jackDiff = config.hasHeadphoneJack === phone.hasHeadphoneJack ? 0 : 1.0;
    const sdDiff = config.hasMicroSd === phone.hasMicroSd ? 0 : 0.85;
    const wirelessDiff = userHasWireless === phone.hasWireless ? 0 : 0.65;
    const camCountDiff = Math.abs(userCameraCount - phoneCam.cameraCount);
    const uwDiff = userHasUw === phoneCam.hasUltrawide ? 0 : 1.0;
    const teleDiff = userHasTele === phoneCam.hasTelephoto ? 0 : 1.0;
    const periDiff = userHasPeriscope === phoneCam.hasPeriscope ? 0 : 1.0;
    const matDiff = userFrameMat === phone.frameMaterial ? 0 : 0.45;

    const weightedDistance =
      screenDiff * 1.35 +
      priceDiff * 1.1 +
      thickDiff * 0.9 +
      bumpDiff * 0.7 +
      weightDiff * 0.8 +
      battDiff * 1.15 +
      perfDiff * 1.05 +
      camDiff * 1.35 +
      jackDiff * 1.1 +
      sdDiff * 0.95 +
      wirelessDiff * 0.7 +
      camCountDiff * 1.95 +
      uwDiff * 1.45 +
      teleDiff * 2.6 +
      periDiff * 1.4 +
      matDiff * 0.55;

    const maxWeight = 19.1;
    const normalized = Math.min(1, weightedDistance / (maxWeight * 0.5));
    let rawPercent = (1 - normalized) * 100;

    // Heavy camera count & lens-type guardrails so e.g. telephoto builds don't match non-telephoto phones
    if (userHasTele && !phoneCam.hasTelephoto) {
      rawPercent -= 18;
    } else if (!userHasTele && phoneCam.hasTelephoto) {
      rawPercent -= 10;
    }

    if (userHasPeriscope && !phoneCam.hasPeriscope) {
      rawPercent -= 7;
    } else if (!userHasPeriscope && phoneCam.hasPeriscope) {
      rawPercent -= 4;
    }

    if (userHasUw !== phoneCam.hasUltrawide) {
      rawPercent -= 9;
    }

    if (camCountDiff >= 2) {
      rawPercent -= 10;
    } else if (camCountDiff === 0 && userHasTele === phoneCam.hasTelephoto) {
      rawPercent += 4;
    }

    if (userHasExtraFiller && phoneCam.hasMacroFiller) {
      rawPercent += 6;
    }

    if (userHasDualTele && phoneCam.cameraCount === 4) {
      rawPercent += 8;
    }

    // Moderate signature hardware trait bias (+12–18% boost for iconic brand ecosystems!)
    const signatureAligns: string[] = [];

    if (userHasFaceId) {
      if (isApple) {
        rawPercent += 14;
        signatureAligns.push('3D Face ID Dynamic Pill');
      } else if (isHonorFaceId) {
        rawPercent += 10;
        signatureAligns.push('3D Face ID pill');
      }
    }

    if (userHasAppleChip && isApple) {
      rawPercent += userHasAppleProChip ? 14 : 7;
      signatureAligns.push(userHasAppleProChip ? '2nm A20 Pro silicon' : '3nm A19 silicon');
    }

    if (userHasTensor && isPixel) {
      rawPercent += 15;
      signatureAligns.push('Google Tensor silicon');
    }

    if (userHasVisor && isPixel) {
      rawPercent += 12;
      signatureAligns.push('Pixel-style camera visor');
    }

    if (userHasRearScreen && phone.brand === 'Xiaomi') {
      rawPercent += 14;
      signatureAligns.push('Rear secondary camera display');
    }

    if (config.hasTempSensor && (phone.id === 'pixel-10-pro' || phone.id === 'pixel-10-pro-xl')) {
      rawPercent += 8;
      signatureAligns.push('IR temperature sensor');
    }

    if (userHasGlyph && isNothing && phone.id !== 'cmf-phone-2-pro') {
      rawPercent += 16;
      signatureAligns.push('Rear Glyph LED interface');
    }

    if (userHasTransparent && isNothing && phone.id !== 'cmf-phone-2-pro') {
      rawPercent += 10;
      signatureAligns.push('Transparent back design');
    }

    if (userHasQuadCam && (isSamsungUltra || isXiaomiUltra)) {
      rawPercent += 12;
      signatureAligns.push('Quad-camera flagship array');
    }

    if (userHasCircularCam && (isXiaomiUltra || phone.id === 'vivo-x300-pro' || phone.id === 'oppo-find-x9-pro' || phone.id === 'oneplus-15')) {
      rawPercent += 9;
      signatureAligns.push('Circular camera deco');
    }

    if (config.hasHeadphoneJack && config.hasMicroSd && isSony) {
      rawPercent += 12;
      signatureAligns.push('3.5mm jack + microSD purist');
    }

    const matchPercent = Math.max(25, Math.min(99, Math.round(rawPercent)));

    const matches: string[] = [...signatureAligns];
    const differences: string[] = [];

    if (Math.abs(displaySize.inches - phone.screenInches) <= 0.25) {
      matches.push(`~${phone.screenInches}" screen size`);
    } else {
      differences.push(
        `Screen: yours ${displaySize.inches}" vs ${phone.screenInches}"`
      );
    }

    if (Math.abs(config.targetBatteryMah - phone.batteryMah) <= 500) {
      matches.push(`Similar ~${phone.batteryMah} mAh battery`);
    } else {
      const sign = config.targetBatteryMah > phone.batteryMah ? 'larger' : 'smaller';
      differences.push(`Your battery is ${sign} (${config.targetBatteryMah} vs ${phone.batteryMah} mAh)`);
    }

    if (Math.abs(computed.estimatedRetailUsd - phone.priceUsd) <= 130) {
      matches.push(`Same ~$${phone.priceUsd} price tier`);
    } else {
      differences.push(`Price: est. $${computed.estimatedRetailUsd} vs $${phone.priceUsd}`);
    }

    if (config.hasHeadphoneJack && phone.hasHeadphoneJack) {
      matches.push('Both have 3.5mm jack');
    } else if (config.hasHeadphoneJack !== phone.hasHeadphoneJack) {
      differences.push(phone.hasHeadphoneJack ? `${phone.name} has 3.5mm jack` : `No 3.5mm jack on ${phone.name}`);
    }

    if (config.hasMicroSd && phone.hasMicroSd) {
      matches.push('Both have microSD slot');
    } else if (config.hasMicroSd !== phone.hasMicroSd) {
      differences.push(phone.hasMicroSd ? `${phone.name} adds microSD` : `No microSD on ${phone.name}`);
    }

    if (userCameraCount === phoneCam.cameraCount) {
      const camLabel =
        userCameraCount === 1
          ? 'Single rear camera'
          : userCameraCount === 2
            ? 'Dual rear cameras'
            : userCameraCount === 3
              ? 'Triple rear cameras'
              : 'Quad rear cameras';
      matches.push(camLabel);
    } else {
      differences.push(`${userCameraCount} rear cameras vs ${phoneCam.cameraCount}`);
    }

    if (userHasPeriscope && phoneCam.hasPeriscope) {
      matches.push('Folded periscope zoom');
    } else if (userHasTele && phoneCam.hasTelephoto) {
      matches.push('Optical telephoto zoom');
    } else if (userHasTele && !phoneCam.hasTelephoto) {
      differences.push(`No telephoto on ${phone.name}`);
    } else if (!userHasTele && phoneCam.hasTelephoto) {
      differences.push(`${phone.name} adds telephoto`);
    } else if (userHasPeriscope !== phoneCam.hasPeriscope) {
      differences.push(phoneCam.hasPeriscope ? `${phone.name} has periscope zoom` : `No periscope on ${phone.name}`);
    }

    if (userFrameMat === phone.frameMaterial) {
      matches.push(`${phone.frameMaterial[0].toUpperCase() + phone.frameMaterial.slice(1)} frame`);
    }

    if (Math.abs(computed.bodyThicknessMm - phone.thicknessMm) <= 0.65) {
      matches.push(`Similar ${phone.thicknessMm}mm thickness`);
    } else if (differences.length < 3) {
      differences.push(`Thickness: ${computed.bodyThicknessMm}mm vs ${phone.thicknessMm}mm`);
    }

    return {
      phone,
      matchPercent,
      matches: matches.slice(0, 4),
      differences: differences.slice(0, 3),
    };
  });

  scored.sort((a, b) => b.matchPercent - a.matchPercent);
  return scored.slice(0, topN);
}
