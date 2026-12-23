import { createExtraGadgets } from './extraGadgets.js';

export type GadgetCategory =
  | 'Smartphones'
  | 'Laptops'
  | 'Gaming'
  | 'Audio'
  | 'Wearables'
  | 'Creator';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface ProductSpecRow {
  label: string;
  value: string;
}

export interface StorageOption {
  label: string;
  deltaUsd: number;
}

export interface GadgetProduct {
  id: string;
  name: string;
  brand: string;
  category: GadgetCategory;
  price: number;
  summary: string;
  image: string;
  imageAlt: string;
  specs: string[];
  detailedSpecs: ProductSpecRow[];
  storageOptions?: StorageOption[];
  colors: ProductColor[];
  availability: string;
  rating: string;
  reviewCount: number;
  photoCredit: string;
  /** Optional path or URL to a licensed .glb / .gltf 3D model (e.g. "/models/iphone-16-pro-max.glb") */
  modelUrl?: string;
}

// Verified free-to-use Unsplash photography
export const PHOTO = {
  phoneDarkFlatlay:
    'https://images.unsplash.com/photo-1592882424544-bceabc7dcd79?auto=format&fit=crop&w=1200&q=80',
  phoneProBlack:
    'https://images.unsplash.com/photo-1702184117235-56002cb13663?auto=format&fit=crop&w=1200&q=80',
  phoneDualAirpods:
    'https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?auto=format&fit=crop&w=1200&q=80',
  phoneTop:
    'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80',
  phoneMinimal:
    'https://images.unsplash.com/photo-1585060544812-6b45742d762f?auto=format&fit=crop&w=1200&q=80',
  laptopViolet:
    'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1200&q=80',
  laptopStudio:
    'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1200&q=80',
  ipadDark:
    'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=1200&q=80',
  tabletHand:
    'https://images.unsplash.com/photo-1561154464-82e9adf32764?auto=format&fit=crop&w=1200&q=80',
  monitorMinimal:
    'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1200&q=80',
  ecosystemFlatlay:
    'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1200&q=80',
  gamingMouseDark:
    'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=1400&q=85',
  gamingKbRgb:
    'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=1400&q=85',
  gamingSwitch:
    'https://images.unsplash.com/photo-1578303512597-81e6cc155b3e?auto=format&fit=crop&w=1600&q=88',
  gamingPs5:
    'https://images.unsplash.com/photo-1606813907291-d86efa9b94db?auto=format&fit=crop&w=1200&q=82',
  gamingPad:
    'https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?auto=format&fit=crop&w=1400&q=85',
  gamingPc:
    'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=1200&q=80',
  gamingEsports:
    'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
  vrHeadset:
    'https://images.unsplash.com/photo-1593508512255-86ab42a8e620?auto=format&fit=crop&w=1200&q=80',
  kbMinimal:
    'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1200&q=80',
  headphonesGold:
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=80',
  headphonesStudio:
    'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=1200&q=80',
  earbudsDuo:
    'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1200&q=80',
  earbudsWhite:
    'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?auto=format&fit=crop&w=1200&q=80',
  speakerPortable:
    'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=1200&q=80',
  micDark:
    'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=1200&q=80',
  audioStudio:
    'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1200&q=80',
  watchDark:
    'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=1200&q=80',
  watchWhite:
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80',
  cameraDark:
    'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1200&q=80',
  cameraInstant:
    'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=1200&q=80',
  droneFlight:
    'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?auto=format&fit=crop&w=1200&q=80',
};

export const GADGETS: GadgetProduct[] = [
  // Smartphones — Flagship Brands (Apple, Samsung, Google, Xiaomi)
  {
    id: 'apple-iphone-16-pro-max',
    name: 'iPhone 16 Pro Max',
    brand: 'Apple',
    category: 'Smartphones',
    price: 1199,
    summary:
      'Grade 5 Titanium flagship powered by A18 Pro with a 6.9-inch Super Retina XDR ProMotion display, Camera Control, and 4K 120 fps Dolby Vision video.',
    image: '/src/assets/images/iphone_16_pro_max_studio_1798000317305.jpg',
    imageAlt: 'Apple iPhone 16 Pro Max in Black Titanium with triple rear camera array on dark slate plinth',
    specs: ['6.9" XDR 120Hz', 'A18 Pro (3nm)', '48MP + 5× Zoom', '256GB Base'],
    detailedSpecs: [
      { label: 'Display', value: '6.9" Super Retina XDR OLED, 2868×1320 (460 ppi), ProMotion 120Hz, Always-On, Dynamic Island, 2,000 nits outdoor peak' },
      { label: 'Chipset', value: 'Apple A18 Pro (3nm), 6-core CPU, 6-core GPU, 16-core Neural Engine' },
      { label: 'Storage', value: '256GB / 512GB / 1TB NVMe' },
      { label: 'Rear Cameras', value: '48MP Fusion (f/1.78, 2nd-gen sensor-shift OIS) · 48MP Ultra Wide (f/2.2, 120° macro) · 12MP 5× Telephoto (120mm, f/2.8, 3D OIS)' },
      { label: 'Front Camera', value: '12MP TrueDepth (f/1.9) with Autofocus & Face ID' },
      { label: 'Video', value: '4K Dolby Vision up to 120 fps, ProRes Log, 4 studio-quality mics with Audio Mix' },
      { label: 'Battery & Charging', value: 'Up to 33 hrs video playback (~4,685 mAh), USB-C (USB 3 10Gbps), MagSafe 25W, Qi2 15W' },
      { label: 'Build & Rating', value: 'Grade 5 Titanium frame, textured matte glass back, Ceramic Shield, Camera Control button, IP68 (6m / 30 min)' },
      { label: 'Connectivity', value: '5G sub-6/mmWave, Wi-Fi 7, Bluetooth 5.3, Ultra Wideband Gen 2, NFC, Dual eSIM' },
      { label: 'Dimensions & Weight', value: '163.0 × 77.6 × 8.25 mm · 227 g' },
    ],
    storageOptions: [
      { label: '256GB', deltaUsd: 0 },
      { label: '512GB', deltaUsd: 200 },
      { label: '1TB', deltaUsd: 400 },
    ],
    colors: [
      { name: 'Black Titanium', hex: '#1D1E22' },
      { name: 'Natural Titanium', hex: '#B9B2A6' },
      { name: 'White Titanium', hex: '#E8E6E1' },
      { name: 'Desert Titanium', hex: '#C7A589' },
    ],
    availability: 'In stock',
    rating: '4.9',
    reviewCount: 1284,
    photoCredit: 'AscendX+ Studio',
  },
  {
    id: 'samsung-galaxy-s25-ultra',
    name: 'Galaxy S25 Ultra',
    brand: 'Samsung',
    category: 'Smartphones',
    price: 1299,
    summary:
      'Titanium AI powerhouse with Snapdragon 8 Elite for Galaxy, 200MP quad camera array, anti-reflective Gorilla Armor 2, and built-in S Pen.',
    image: '/src/assets/images/galaxy_s25_ultra_studio_1798000318532.jpg',
    imageAlt: 'Samsung Galaxy S25 Ultra in Titanium Black showing floating rear camera rings on dark plinth',
    specs: ['6.9" QHD+ 120Hz', 'Snapdragon 8 Elite', '200MP Quad Cam', '5,000 mAh'],
    detailedSpecs: [
      { label: 'Display', value: '6.9" Dynamic LTPO AMOLED 2X QHD+ (3120×1440), 1–120Hz adaptive, Vision Booster, Corning Gorilla Armor 2' },
      { label: 'Chipset', value: 'Qualcomm Snapdragon 8 Elite for Galaxy (3nm), Octa-core up to 4.47 GHz, Adreno 830 GPU' },
      { label: 'Memory & Storage', value: '12GB LPDDR5X RAM · 256GB / 512GB / 1TB UFS 4.0' },
      { label: 'Rear Cameras', value: '200MP Wide (f/1.7, OIS) · 50MP 5× Periscope (f/3.4, OIS) · 10MP 3× Telephoto (f/2.4, OIS) · 50MP Ultra-Wide (f/1.9, 120°)' },
      { label: 'Front Camera', value: '12MP Dual Pixel AF (f/2.2)' },
      { label: 'Video', value: '8K @ 30fps, 4K @ 120fps, 10-bit HDR Log video' },
      { label: 'Battery & Charging', value: '5,000 mAh · 45W wired Super Fast Charging (65% in 30 min), Qi2 / 15W Wireless, PowerShare' },
      { label: 'Build & Rating', value: 'Titanium frame, integrated S Pen stylus, ultrasonic fingerprint sensor, IP68 water & dust resistance' },
      { label: 'OS & Connectivity', value: 'Android 15 / One UI 7 with Galaxy AI (7 yrs OS updates) · 5G, Wi-Fi 7, BT 5.4, UWB' },
      { label: 'Dimensions & Weight', value: '162.8 × 77.6 × 8.2 mm · 218 g' },
    ],
    storageOptions: [
      { label: '256GB', deltaUsd: 0 },
      { label: '512GB', deltaUsd: 120 },
      { label: '1TB', deltaUsd: 360 },
    ],
    colors: [
      { name: 'Titanium Black', hex: '#1B1C20' },
      { name: 'Titanium Silverblue', hex: '#8F9FB3' },
      { name: 'Titanium Gray', hex: '#9A9B96' },
      { name: 'Titanium Whitesilver', hex: '#E3E5E8' },
    ],
    availability: 'In stock',
    rating: '4.9',
    reviewCount: 942,
    photoCredit: 'AscendX+ Studio',
  },
  {
    id: 'google-pixel-9-pro',
    name: 'Google Pixel 9 Pro',
    brand: 'Google',
    category: 'Smartphones',
    price: 999,
    summary:
      'Pro-grade compact camera flagship with 16GB RAM, Tensor G4 silicon, Super Actua 3,000-nit LTPO OLED, and 7 years of guaranteed Pixel drops.',
    image: '/src/assets/images/pixel_9_pro_studio_1798000318802.jpg',
    imageAlt: 'Google Pixel 9 Pro in Obsidian showing horizontal pill camera visor on dark pedestal',
    specs: ['6.3" 3000-nit', 'Google Tensor G4', '16GB RAM', '50MP + 5× Pro'],
    detailedSpecs: [
      { label: 'Display', value: '6.3" Super Actua LTPO OLED (2856×1280, 495 ppi), 1–120Hz, 2,000 nits HDR / 3,000 nits peak, Victus 2' },
      { label: 'Chipset', value: 'Google Tensor G4 (4nm) with Titan M2 security coprocessor, Mali-G715 MC7 GPU' },
      { label: 'Memory & Storage', value: '16GB RAM · 128GB / 256GB / 512GB / 1TB' },
      { label: 'Rear Cameras', value: '50MP Octa PD Wide (f/1.7, OIS) · 48MP Quad PD 5× Periscope (f/2.8, OIS) · 48MP Ultra-Wide (f/1.7, 123°)' },
      { label: 'Front Camera', value: '42MP Dual PD Ultra-Wide AF (f/2.2, 103° FOV)' },
      { label: 'Video', value: '8K @ 30fps via Video Boost, 4K @ 60fps 10-bit HDR, Night Sight Video' },
      { label: 'Battery & Charging', value: '4,700 mAh · 27W wired PD (55% in 30 min), 21W Pixel Stand / Qi wireless, Battery Share' },
      { label: 'Build & Rating', value: 'Matte glass back, polished aluminum frame, IP68 dust & water resistance, ultrasonic fingerprint' },
      { label: 'OS & Connectivity', value: 'Android with 7 years OS/security updates · 5G, Wi-Fi 7, BT 5.3, UWB, Satellite SOS' },
      { label: 'Dimensions & Weight', value: '152.8 × 72.0 × 8.5 mm · 199 g' },
    ],
    storageOptions: [
      { label: '128GB', deltaUsd: 0 },
      { label: '256GB', deltaUsd: 100 },
      { label: '512GB', deltaUsd: 220 },
      { label: '1TB', deltaUsd: 450 },
    ],
    colors: [
      { name: 'Obsidian', hex: '#222428' },
      { name: 'Porcelain', hex: '#E6E2DC' },
      { name: 'Hazel', hex: '#889087' },
      { name: 'Rose Quartz', hex: '#DFC5C8' },
    ],
    availability: 'In stock',
    rating: '4.8',
    reviewCount: 681,
    photoCredit: 'AscendX+ Studio',
  },
  {
    id: 'xiaomi-15-ultra',
    name: 'Xiaomi 15 Ultra',
    brand: 'Xiaomi',
    category: 'Smartphones',
    price: 1249,
    summary:
      'Co-engineered with Leica Summilux optics featuring a 1-inch Sony LYT-900 main sensor, 200MP periscope telephoto, 3,200-nit WQHD+ screen, and 90W HyperCharge.',
    image: '/src/assets/images/xiaomi_15_ultra_studio_1798000320568.jpg',
    imageAlt: 'Xiaomi 15 Ultra two-tone black leatherette flagship with circular knurled quad-camera island',
    specs: ['6.73" WQHD+', '200MP Leica', 'Snapdragon 8 Elite', '90W + 5,410 mAh'],
    detailedSpecs: [
      { label: 'Display', value: '6.73" WQHD+ (3200×1440) LTPO AMOLED, 1–120Hz, 3,200 nits peak, Dolby Vision, HDR10+, Shield Glass 2.0' },
      { label: 'Chipset', value: 'Qualcomm Snapdragon 8 Elite (3nm), dual-channel IceLoop vapor cooling' },
      { label: 'Memory & Storage', value: '16GB LPDDR5X RAM · 512GB / 1TB UFS 4.1' },
      { label: 'Rear Cameras (Leica)', value: '50MP 1-inch Sony LYT-900 (f/1.63, OIS) · 200MP 100mm Periscope (f/2.6, OIS) · 50MP 70mm Floating Telephoto · 50MP Ultra-Wide (14mm, 115°)' },
      { label: 'Front Camera', value: '32MP In-Display (f/2.0, 4K60 video)' },
      { label: 'Video', value: '8K @ 30fps, 4K @ 120fps, 10-bit Log recording with Leica LUT profiles' },
      { label: 'Battery & Charging', value: '5,410 mAh Silicon-Carbon · 90W wired HyperCharge, 50W wireless HyperCharge, reverse wireless' },
      { label: 'Build & Rating', value: 'CNC aluminum frame, Leica-inspired camera grip finish, ultrasonic fingerprint, IP68' },
      { label: 'OS & Connectivity', value: 'Xiaomi HyperOS 2 (Android 15) · 5G, Wi-Fi 7, BT 6.0, IR blaster, USB 3.2 Gen 2 (10Gbps)' },
      { label: 'Dimensions & Weight', value: '161.3 × 75.3 × 9.35 mm · 226 g' },
    ],
    storageOptions: [
      { label: '512GB', deltaUsd: 0 },
      { label: '1TB', deltaUsd: 200 },
    ],
    colors: [
      { name: 'Silver Chrome', hex: '#C8CBD0' },
      { name: 'Obsidian Black', hex: '#1B1C20' },
      { name: 'Alpine White', hex: '#EAEBED' },
    ],
    availability: 'Limited run',
    rating: '4.9',
    reviewCount: 428,
    photoCredit: 'AscendX+ Studio',
  },
  {
    id: 'apple-iphone-16',
    name: 'iPhone 16',
    brand: 'Apple',
    category: 'Smartphones',
    price: 799,
    summary:
      'Everyday Apple Intelligence powerhouse featuring the 3nm A18 chip, vertical 48MP Fusion camera with Macro, Action button, and Camera Control.',
    image: PHOTO.phoneDualAirpods,
    imageAlt: 'Apple iPhone 16 next to white wireless earbuds on desk',
    specs: ['6.1" OLED XDR', 'Apple A18 (3nm)', '48MP Fusion', 'MagSafe 25W'],
    detailedSpecs: [
      { label: 'Display', value: '6.1" Super Retina XDR OLED, 2556×1179 (460 ppi), 60Hz, Dynamic Island, 2,000 nits peak outdoor' },
      { label: 'Chipset', value: 'Apple A18 (3nm), 6-core CPU, 5-core GPU, 16-core Neural Engine' },
      { label: 'Storage', value: '128GB / 256GB / 512GB' },
      { label: 'Rear Cameras', value: '48MP Fusion Main (f/1.6, sensor-shift OIS, 2× optical-quality zoom) · 12MP Ultra Wide (f/2.2, 120°, Macro)' },
      { label: 'Front Camera', value: '12MP TrueDepth (f/1.9, AF)' },
      { label: 'Battery & Charging', value: '3,561 mAh (up to 22 hrs video), USB-C, MagSafe 25W, Qi2 15W' },
      { label: 'Build & Rating', value: 'Aerospace-grade aluminum, color-infused glass back, Action button, Camera Control, IP68' },
      { label: 'Dimensions & Weight', value: '147.6 × 71.6 × 7.8 mm · 170 g' },
    ],
    storageOptions: [
      { label: '128GB', deltaUsd: 0 },
      { label: '256GB', deltaUsd: 100 },
      { label: '512GB', deltaUsd: 300 },
    ],
    colors: [
      { name: 'Ultramarine', hex: '#4B63D1' },
      { name: 'Teal', hex: '#639E9B' },
      { name: 'Black', hex: '#1E2024' },
      { name: 'White', hex: '#ECECEE' },
    ],
    availability: 'In stock',
    rating: '4.8',
    reviewCount: 734,
    photoCredit: 'Unsplash',
  },
  {
    id: 'samsung-galaxy-s25',
    name: 'Galaxy S25',
    brand: 'Samsung',
    category: 'Smartphones',
    price: 799,
    summary:
      'Featherlight 162g flagship packing Snapdragon 8 Elite for Galaxy, 12GB RAM, adaptive 120Hz Dynamic AMOLED 2X, and 3× optical telephoto zoom.',
    image: PHOTO.phoneDarkFlatlay,
    imageAlt: 'Samsung Galaxy S25 compact flagship flat-lay',
    specs: ['6.2" 120Hz AMOLED', 'Snapdragon 8 Elite', '12GB RAM', '162g Slim'],
    detailedSpecs: [
      { label: 'Display', value: '6.2" Dynamic LTPO AMOLED 2X FHD+ (2340×1080, 416 ppi), 1–120Hz, 2,600 nits peak' },
      { label: 'Chipset', value: 'Qualcomm Snapdragon 8 Elite for Galaxy (3nm), Adreno 830 GPU' },
      { label: 'Memory & Storage', value: '12GB LPDDR5X RAM · 128GB / 256GB / 512GB' },
      { label: 'Rear Cameras', value: '50MP Wide (f/1.8, OIS) · 10MP 3× Telephoto (f/2.4, OIS) · 12MP Ultra-Wide (f/2.2, 120°)' },
      { label: 'Front Camera', value: '12MP Dual Pixel (f/2.2)' },
      { label: 'Battery & Charging', value: '4,000 mAh · 25W wired fast charge, Fast Wireless Charging 2.0, PowerShare' },
      { label: 'Build & Rating', value: 'Armor Aluminum 2 frame, Gorilla Glass Victus 2, IP68 water & dust resistance' },
      { label: 'Dimensions & Weight', value: '146.9 × 70.5 × 7.2 mm · 162 g' },
    ],
    storageOptions: [
      { label: '128GB', deltaUsd: 0 },
      { label: '256GB', deltaUsd: 60 },
      { label: '512GB', deltaUsd: 180 },
    ],
    colors: [
      { name: 'Navy', hex: '#283A66' },
      { name: 'Icyblue', hex: '#B9CCE0' },
      { name: 'Mint', hex: '#BED5CC' },
      { name: 'Silver Shadow', hex: '#90949C' },
    ],
    availability: 'In stock',
    rating: '4.8',
    reviewCount: 512,
    photoCredit: 'Unsplash',
  },

  // Laptops & Displays
  {
    id: 'apple-macbook-pro-14-m4',
    name: 'MacBook Pro 14" (M4 Pro)',
    brand: 'Apple',
    category: 'Laptops',
    price: 1999,
    summary:
      'Pro workstation with M4 Pro silicon, 120Hz Liquid Retina XDR display, Thunderbolt 5 ports, 24GB unified memory, and up to 22-hour battery life.',
    image: '/src/assets/images/macbook_pro_14_studio_1798000320084.jpg',
    imageAlt: 'Apple MacBook Pro 14-inch in Space Black with dark turned-off display on studio plinth',
    specs: ['14.2" XDR 120Hz', 'M4 Pro 12-Core', '24GB Unified', '22h Battery'],
    detailedSpecs: [
      { label: 'Display', value: '14.2" Liquid Retina XDR Mini-LED (3024×1964, 254 ppi), ProMotion 120Hz, 1,000 nits SDR / 1,600 nits HDR peak' },
      { label: 'Chipset', value: 'Apple M4 Pro (12-core CPU: 8P+4E, 16-core GPU, 16-core Neural Engine, hardware ray tracing)' },
      { label: 'Memory & Storage', value: '24GB Unified Memory (273 GB/s bandwidth) · 512GB / 1TB SSD' },
      { label: 'Ports', value: '3× Thunderbolt 5 (120 Gb/s), HDMI (up to 8K60), SDXC card slot, MagSafe 3, 3.5mm high-impedance jack' },
      { label: 'Battery & Power', value: '72.4 Wh Li-Po · up to 22 hrs video streaming / 15 hrs web · 70W/96W USB-C fast charge' },
      { label: 'Audio & Camera', value: '6-speaker force-cancelling sound system, Spatial Audio, 12MP Center Stage camera' },
      { label: 'Connectivity', value: 'Wi-Fi 6E (802.11ax), Bluetooth 5.3' },
      { label: 'Dimensions & Weight', value: '312.6 × 221.2 × 15.5 mm · 1.60 kg' },
    ],
    storageOptions: [
      { label: '24GB / 512GB', deltaUsd: 0 },
      { label: '24GB / 1TB', deltaUsd: 400 },
      { label: '48GB / 1TB', deltaUsd: 800 },
    ],
    colors: [
      { name: 'Space Black', hex: '#1B1C20' },
      { name: 'Silver', hex: '#C9CDD6' },
    ],
    availability: 'In stock',
    rating: '4.9',
    reviewCount: 846,
    photoCredit: 'AscendX+ Studio',
  },
  {
    id: 'samsung-galaxy-book5-pro',
    name: 'Galaxy Book5 Pro 360',
    brand: 'Samsung',
    category: 'Laptops',
    price: 1699,
    summary:
      'Convertible 2-in-1 Copilot+ PC with Intel Core Ultra 7 Series 2, 16-inch Dynamic AMOLED 2X touch panel, S Pen in-box, and quad Dolby Atmos speakers.',
    image: PHOTO.laptopStudio,
    imageAlt: 'Ultra-thin silver aluminum convertible laptop on clean desk',
    specs: ['16" 3K AMOLED', 'Core Ultra 7', 'S Pen Included', '25h Video'],
    detailedSpecs: [
      { label: 'Display', value: '16.0" Dynamic AMOLED 2X Touch (2880×1800, 120Hz), Vision Booster, Corning Gorilla Glass DX' },
      { label: 'Processor', value: 'Intel Core Ultra 7 256V (47 TOPS NPU), Intel Arc 140V Graphics' },
      { label: 'Memory & Storage', value: '16GB LPDDR5X RAM · 1TB PCIe NVMe SSD' },
      { label: 'Ports', value: '2× Thunderbolt 4, USB-A 3.2, HDMI 2.1 (8K60), microSD reader, 3.5mm jack' },
      { label: 'Battery', value: '76 Wh · up to 25 hrs video playback · 65W USB-C charging' },
      { label: 'Features', value: '360° hinge, S Pen included, quad speakers with Dolby Atmos, Wi-Fi 7' },
      { label: 'Dimensions & Weight', value: '355.4 × 252.2 × 12.8 mm · 1.69 kg' },
    ],
    colors: [
      { name: 'Moonstone Gray', hex: '#7A7E8A' },
      { name: 'Platinum Silver', hex: '#C8CCD4' },
    ],
    availability: 'In stock',
    rating: '4.8',
    reviewCount: 289,
    photoCredit: 'Unsplash',
  },
  {
    id: 'apple-studio-display-27',
    name: 'Apple Studio Display 27"',
    brand: 'Apple',
    category: 'Laptops',
    price: 1599,
    summary:
      'Reference 5K Retina monitor featuring 600-nit brightness, 12MP Center Stage webcam, studio three-mic array, and 96W single-cable laptop charging.',
    image: PHOTO.monitorMinimal,
    imageAlt: 'Apple Studio Display 27-inch aluminum monitor on minimalist desk',
    specs: ['27" 5K Retina', '600 nits P3', '96W Host PD', '6 Speakers'],
    detailedSpecs: [
      { label: 'Panel', value: '27" 5K Retina IPS LCD (5120×2880, 218 ppi), 600 nits, P3 wide color, True Tone' },
      { label: 'Chip', value: 'Apple A13 Bionic for Center Stage, Spatial Audio & "Hey Siri"' },
      { label: 'Camera & Audio', value: '12MP Ultra Wide Center Stage · 6-speaker system with Spatial Audio · 3-mic studio array' },
      { label: 'Connectivity', value: '1× Thunderbolt 3 upstream (96W host charging), 3× USB-C downstream (10Gb/s)' },
      { label: 'Build', value: 'Anodized aluminum enclosure, tilt-adjustable stand (-5° to +25°)' },
      { label: 'Dimensions & Weight', value: '623 × 478 × 168 mm · 6.3 kg' },
    ],
    colors: [{ name: 'Anodized Silver', hex: '#C7CBD4' }],
    availability: 'In stock',
    rating: '4.8',
    reviewCount: 412,
    photoCredit: 'Unsplash',
  },

  // Gaming
  {
    id: 'sony-ps5-pro-console',
    name: 'PlayStation 5 Pro',
    brand: 'Sony',
    category: 'Gaming',
    price: 699,
    summary:
      'Sony’s most powerful console with PSSR AI upscaling, 67% more GPU compute units, 2–3× faster ray tracing, 2TB custom NVMe SSD, and Wi-Fi 7.',
    image: '/src/assets/images/ps5_pro_studio_1798000320519.jpg',
    imageAlt: 'Sony PlayStation 5 Pro white console with triple black louvered vents on dark studio plinth',
    specs: ['16.7 TFLOPS GPU', '2TB NVMe SSD', 'PSSR AI 4K', 'Wi-Fi 7'],
    detailedSpecs: [
      { label: 'CPU', value: 'x86-64 AMD Ryzen "Zen 2", 8 cores / 16 threads (up to 3.85 GHz Boost)' },
      { label: 'GPU', value: 'Custom AMD RDNA, 16.7 TFLOPS, 67% more CUs, 2–3× faster Ray Tracing' },
      { label: 'Upscaling', value: 'PlayStation Spectral Super Resolution (PSSR) AI-driven 4K upscaling' },
      { label: 'Memory', value: '16GB GDDR6 (576 GB/s) + 2GB DDR5 system memory' },
      { label: 'Storage', value: '2TB custom NVMe SSD + M.2 PCIe Gen4 expansion slot' },
      { label: 'Ports & Network', value: 'HDMI 2.1 (4K/120Hz, 8K, VRR), 2× USB-C, 2× USB-A, Gigabit Ethernet, Wi-Fi 7, BT 5.1' },
      { label: 'Dimensions & Weight', value: '388 × 89 × 216 mm · 3.1 kg · Max power 390W' },
    ],
    colors: [{ name: 'Chalk / Obsidian', hex: '#E3E5EC' }],
    availability: 'In stock',
    rating: '4.9',
    reviewCount: 1120,
    photoCredit: 'AscendX+ Studio',
  },
  {
    id: 'nintendo-switch-oled-handheld',
    name: 'Nintendo Switch OLED',
    brand: 'Nintendo',
    category: 'Gaming',
    price: 349,
    summary:
      'Vibrant 7-inch OLED handheld with wide adjustable stand, wired LAN dock, enhanced onboard audio, and 64GB internal storage.',
    image: '/src/assets/images/switch_oled_studio_1798002375176.jpg',
    imageAlt: 'Nintendo Switch OLED white edition handheld console with turned-off display on dark plinth',
    specs: ['7" OLED Screen', '64GB Storage', 'LAN Dock', '9h Max Battery'],
    detailedSpecs: [
      { label: 'Display', value: '7.0" Capacitive Multi-Touch OLED (1280×720 handheld / 1080p60 docked)' },
      { label: 'Chipset', value: 'Custom NVIDIA Tegra processor' },
      { label: 'Storage', value: '64GB internal (expandable via microSDXC up to 2TB)' },
      { label: 'Battery Life', value: 'Approx. 4.5–9 hours depending on game · USB-C charging (~3 hrs)' },
      { label: 'Modes', value: 'TV Mode, Tabletop Mode (wide aluminum stand), Handheld Mode' },
      { label: 'Audio & Comms', value: 'Enhanced stereo speakers, Wi-Fi, Bluetooth 4.1, Wired LAN in dock' },
      { label: 'Dimensions & Weight', value: '242 × 102 × 13.9 mm · 420 g (with Joy-Con)' },
    ],
    colors: [
      { name: 'Neon Cyan / Red', hex: '#00C8E8' },
      { name: 'White Edition', hex: '#E8EAF0' },
    ],
    availability: 'In stock',
    rating: '4.9',
    reviewCount: 2340,
    photoCredit: 'AscendX+ Studio',
  },
  {
    id: 'asus-rog-azoth-key-75',
    name: 'ASUS ROG Azoth 75%',
    brand: 'ASUS ROG',
    category: 'Gaming',
    price: 249,
    summary:
      'Custom gasket-mount 75% wireless gaming keyboard with OLED status screen, hot-swappable lubricated NX switches, and tri-mode SpeedNova wireless.',
    image: '/src/assets/images/rog_azoth_keyboard_studio_1798002374687.jpg',
    imageAlt: 'ASUS ROG Azoth 75% gunmetal aluminum mechanical keyboard with rotary knob and turned-off OLED',
    specs: ['75% Gasket Mount', 'OLED Display', 'Hot-Swap NX', 'Tri-Mode BT/2.4G'],
    detailedSpecs: [
      { label: 'Layout & Mount', value: '75% compact layout · silicone gasket mount with 3-layer dampening foam' },
      { label: 'Switches', value: 'Pre-lubed hot-swappable ROG NX Mechanical (Snow / Storm)' },
      { label: 'Display & Knob', value: '2" monochrome OLED panel with 3-way control knob' },
      { label: 'Connectivity', value: '2.4GHz ROG SpeedNova (1,000Hz), Bluetooth 5.1 (3 devices), USB-C wired' },
      { label: 'Battery Life', value: 'Up to 2,000+ hours (RGB/OLED off) · USB-C charging' },
      { label: 'Keycaps & Weight', value: 'ROG PBT doubleshot keycaps · 1.186 kg (metal top plate)' },
    ],
    colors: [
      { name: 'Gunmetal RGB', hex: '#1E202C' },
      { name: 'Moonlight White', hex: '#E3E5EC' },
    ],
    availability: 'In stock',
    rating: '4.8',
    reviewCount: 418,
    photoCredit: 'AscendX+ Studio',
  },
  {
    id: 'logitech-gpx-superlight-mouse',
    name: 'Logitech G Pro X Superlight 2',
    brand: 'Logitech G',
    category: 'Gaming',
    price: 159,
    summary:
      '60g esports wireless mouse featuring HERO 2 44K sensor, Lightforce hybrid optical-mechanical switches, and native 8,000Hz polling.',
    image: '/src/assets/images/gpx_superlight_mouse_studio_1798002377928.jpg',
    imageAlt: 'Logitech G Pro X Superlight 2 matte black wireless esports mouse on dark studio plinth',
    specs: ['60g Weight', 'HERO 2 44K DPI', '8,000Hz Poll', '95h Battery'],
    detailedSpecs: [
      { label: 'Sensor', value: 'HERO 2 optical sensor · up to 44,000 DPI, 888 IPS, 88G acceleration' },
      { label: 'Switches', value: 'LIGHTFORCE Hybrid Optical-Mechanical primary switches' },
      { label: 'Polling Rate', value: 'Up to 8,000Hz wireless (LIGHTSPEED receiver included)' },
      { label: 'Battery & Charge', value: 'Up to 95 hours continuous movement · USB-C & POWERPLAY compatible' },
      { label: 'Feet & Weight', value: 'Zero-additive PTFE skates · 60 g · 125 × 63.5 × 40 mm' },
    ],
    colors: [
      { name: 'Black', hex: '#171920' },
      { name: 'White', hex: '#E5E7ED' },
      { name: 'Magenta', hex: '#FF2E93' },
    ],
    availability: 'In stock',
    rating: '4.9',
    reviewCount: 892,
    photoCredit: 'AscendX+ Studio',
  },
  {
    id: 'sony-dualsense-controller',
    name: 'PlayStation DualSense Wireless',
    brand: 'Sony',
    category: 'Gaming',
    price: 74,
    summary:
      'Signature PS5 & PC wireless gamepad delivering dual-actuator haptic feedback, dynamic adaptive triggers, motion control, and built-in mic array.',
    image: PHOTO.gamingPad,
    imageAlt: 'PlayStation DualSense wireless controller in neon blue studio light',
    specs: ['Haptic Feedback', 'Adaptive Triggers', 'USB-C / BT 5.1', 'Built-in Mic'],
    detailedSpecs: [
      { label: 'Feedback', value: 'Dual voice-coil actuators (haptics) + L2/R2 adaptive resistance triggers' },
      { label: 'Audio', value: 'Integrated microphone array, mono speaker, 3.5mm TRRS headset jack' },
      { label: 'Connectivity', value: 'Bluetooth 5.1 & USB-C (native PS5, PC, Mac, iOS & Android support)' },
      { label: 'Battery', value: '1,560 mAh Li-Ion · approx. 10–12 hrs play' },
      { label: 'Dimensions & Weight', value: '160 × 66 × 106 mm · 280 g' },
    ],
    colors: [
      { name: 'Cosmic Indigo', hex: '#5D56E8' },
      { name: 'Midnight Black', hex: '#1F222C' },
      { name: 'Cobalt Blue', hex: '#1C5BD8' },
    ],
    availability: 'In stock',
    rating: '4.8',
    reviewCount: 1840,
    photoCredit: 'Unsplash',
  },
  {
    id: 'alienware-aurora-r16-pc',
    name: 'Alienware Aurora R16 RTX',
    brand: 'Dell Alienware',
    category: 'Gaming',
    price: 2399,
    summary:
      'Compact whisper-quiet liquid-cooled desktop tower configured with Intel Core Ultra 9, NVIDIA GeForce RTX 4080 Super, and 32GB DDR5.',
    image: PHOTO.gamingPc,
    imageAlt: 'Gaming desktop PC next to curved display on dark desk',
    specs: ['RTX 4080 Super', '32GB DDR5', '2TB NVMe SSD', '240mm Liquid'],
    detailedSpecs: [
      { label: 'Graphics', value: 'NVIDIA GeForce RTX 4080 Super 16GB GDDR6X (DLSS 3.5, ray tracing)' },
      { label: 'Processor', value: 'Intel Core i9-14900F (24 cores, up to 5.8 GHz)' },
      { label: 'Memory & Storage', value: '32GB DDR5-5600 · 2TB PCIe NVMe M.2 SSD' },
      { label: 'Cooling & PSU', value: '240mm AIO liquid cooling · 1000W 80+ Platinum power supply' },
      { label: 'Networking', value: '2.5GbE LAN, Wi-Fi 6E, Bluetooth 5.3' },
      { label: 'Dimensions', value: '418 × 197 × 458.4 mm · Legend 3 matte chassis' },
    ],
    colors: [{ name: 'Basalt Black', hex: '#20222E' }],
    availability: 'Ships in 3 days',
    rating: '4.9',
    reviewCount: 214,
    photoCredit: 'Unsplash',
  },

  // Audio
  {
    id: 'sony-wh1000xm5-headphones',
    name: 'Sony WH-1000XM5',
    brand: 'Sony',
    category: 'Audio',
    price: 399,
    summary:
      'Industry-leading noise-canceling over-ears driven by Dual Processors (QN1 + V1), 8 beamforming microphones, 30mm carbon drivers, and LDAC lossless.',
    image: '/src/assets/images/sony_wh1000xm5_studio_1798002375725.jpg',
    imageAlt: 'Sony WH-1000XM5 matte black wireless noise-canceling headphones on dark pedestal',
    specs: ['Dual Chip ANC', '30h Battery', 'LDAC Hi-Res', '250g Light'],
    detailedSpecs: [
      { label: 'Driver Unit', value: '30mm dome type, carbon fiber composite soft-edge diaphragm' },
      { label: 'Noise Cancellation', value: 'HD Processor QN1 + Integrated Processor V1 · 8 microphones · Auto NC Optimizer' },
      { label: 'Frequency Response', value: '4Hz–40kHz (wired) · 20Hz–40kHz (LDAC 96kHz 990kbps)' },
      { label: 'Codecs & BT', value: 'Bluetooth 5.2 multipoint · SBC, AAC, LDAC · DSEE Extreme upscaling' },
      { label: 'Battery & Charge', value: 'Up to 30 hrs (ANC on) / 40 hrs (ANC off) · 3 min USB-PD = 3 hrs playback' },
      { label: 'Weight', value: '250 g · includes collapsible carrying case' },
    ],
    colors: [
      { name: 'Black', hex: '#1B1C22' },
      { name: 'Platinum Silver', hex: '#D8D4CC' },
      { name: 'Midnight Blue', hex: '#25324B' },
    ],
    availability: 'In stock',
    rating: '4.9',
    reviewCount: 2115,
    photoCredit: 'AscendX+ Studio',
  },
  {
    id: 'apple-airpods-pro-2-buds',
    name: 'AirPods Pro 2 (USB-C)',
    brand: 'Apple',
    category: 'Audio',
    price: 249,
    summary:
      'Apple H2 powered wireless earbuds featuring Adaptive Audio, 2× stronger ANC, Conversation Awareness, Personalized Spatial Audio, and IP54 durability.',
    image: PHOTO.earbudsDuo,
    imageAlt: 'Apple AirPods Pro 2 in open MagSafe charging cases',
    specs: ['Apple H2 Chip', 'Adaptive ANC', '30h Total Case', 'IP54 Dust/Water'],
    detailedSpecs: [
      { label: 'Chipset', value: 'Apple H2 headphone chip · Apple U1 Precision Finding chip in case' },
      { label: 'Audio Modes', value: 'Pro-level ANC, Adaptive Audio, Transparency, Conversation Awareness, Spatial Audio' },
      { label: 'Battery Life', value: 'Up to 6 hrs ANC listening (single charge) · up to 30 hrs with USB-C MagSafe Case' },
      { label: 'Protection', value: 'IP54 dust, sweat, and water resistant (earbuds and charging case)' },
      { label: 'Charging', value: 'USB-C, MagSafe, Apple Watch puck, and Qi wireless chargers' },
      { label: 'Dimensions & Weight', value: 'Earbud: 30.9×21.8×24.0 mm (5.3 g) · Case: 45.2×60.6×21.7 mm (50.8 g)' },
    ],
    colors: [{ name: 'Chalk White', hex: '#ECEEF2' }],
    availability: 'In stock',
    rating: '4.9',
    reviewCount: 3420,
    photoCredit: 'Unsplash',
  },
  {
    id: 'jbl-charge-5-speaker',
    name: 'JBL Charge 5 Portable',
    brand: 'JBL',
    category: 'Audio',
    price: 179,
    summary:
      'Rugged IP67 waterproof Bluetooth speaker with racetrack driver, dual passive bass radiators, 20-hour battery, and integrated USB powerbank.',
    image: '/src/assets/images/jbl_charge_5_studio_1798002377693.jpg',
    imageAlt: 'JBL Charge 5 matte black cylindrical portable Bluetooth speaker on dark charcoal plinth',
    specs: ['IP67 Waterproof', '20h Playtime', '40W RMS Output', 'Powerbank Out'],
    detailedSpecs: [
      { label: 'Transducers', value: '52×90mm woofer (30W RMS) + 20mm tweeter (10W RMS) + dual bass radiators' },
      { label: 'Frequency Response', value: '60Hz – 20kHz · SNR > 80 dB' },
      { label: 'Battery', value: '27 Wh (7,500 mAh) · up to 20 hrs playtime · USB-A phone charging out' },
      { label: 'Durability', value: 'IP67 waterproof & dustproof · PartyBoost stereo pairing' },
      { label: 'Dimensions & Weight', value: '223 × 96.5 × 94 mm · 960 g' },
    ],
    colors: [
      { name: 'Squad Black', hex: '#1E2028' },
      { name: 'Neon Teal', hex: '#00A8B8' },
    ],
    availability: 'In stock',
    rating: '4.8',
    reviewCount: 912,
    photoCredit: 'AscendX+ Studio',
  },
  {
    id: 'shure-sm7db-mic',
    name: 'Shure SM7dB Dynamic Mic',
    brand: 'Shure',
    category: 'Audio',
    price: 499,
    summary:
      'Iconic broadcast vocal microphone updated with a built-in +18/+28 dB transparent preamp, bass roll-off, and mid-range presence boost.',
    image: PHOTO.micDark,
    imageAlt: 'Shure SM7dB studio dynamic vocal microphone mounted on arm',
    specs: ['+28dB Preamp', 'Cardioid XLR', '50Hz–20kHz', 'Air Suspension'],
    detailedSpecs: [
      { label: 'Type & Pattern', value: 'Dynamic (moving coil) · Cardioid polar pattern' },
      { label: 'Built-in Preamp', value: 'Bypass / +18 dB / +28 dB clean gain (48V phantom power)' },
      { label: 'Frequency Response', value: '50 Hz to 20,000 Hz · switchable bass roll-off & presence boost' },
      { label: 'Isolation', value: 'Internal air-suspension shock isolation + electromagnetic hum shielding' },
      { label: 'Connector & Weight', value: '3-pin XLR output · 837 g rugged aluminum yoke chassis' },
    ],
    colors: [{ name: 'Matte Black', hex: '#181922' }],
    availability: 'In stock',
    rating: '4.9',
    reviewCount: 342,
    photoCredit: 'Unsplash',
  },

  // Wearables & Tablets
  {
    id: 'apple-watch-ultra-2-watch',
    name: 'Apple Watch Ultra 2',
    brand: 'Apple',
    category: 'Wearables',
    price: 799,
    summary:
      '49mm Grade 5 Titanium adventure watch featuring a 3,000-nit sapphire display, S9 SiP, precision dual-frequency L1+L5 GPS, and 72-hour endurance.',
    image: PHOTO.watchDark,
    imageAlt: 'Apple Watch Ultra 2 titanium smartwatch dark display close-up',
    specs: ['49mm Titanium', '3,000-nit OLED', '100m Dive Rated', '72h Low Power'],
    detailedSpecs: [
      { label: 'Display', value: 'Always-On Retina LTPO2 OLED (410×502), flat sapphire crystal, 3,000 nits peak' },
      { label: 'Case & Durability', value: '49mm Titanium · 100m water (40m recreational dive EN13319), IP6X, MIL-STD 810H' },
      { label: 'Chipset', value: 'Apple S9 SiP (64-bit dual-core), 4-core Neural Engine, U2 Ultra Wideband, 64GB' },
      { label: 'Sensors', value: 'ECG, optical HR Gen 3, SpO2, water temp, depth gauge, dual-freq L1+L5 GPS' },
      { label: 'Battery', value: 'Up to 36 hrs normal / up to 72 hrs Low Power Mode · Fast wireless charging' },
      { label: 'Dimensions & Weight', value: '49 × 44 × 14.4 mm · 61.4 g (case only)' },
    ],
    colors: [
      { name: 'Black Titanium', hex: '#1B1C20' },
      { name: 'Natural Titanium', hex: '#B9B2A6' },
    ],
    availability: 'In stock',
    rating: '4.9',
    reviewCount: 745,
    photoCredit: 'Unsplash',
  },
  {
    id: 'samsung-galaxy-watch-ultra-watch',
    name: 'Galaxy Watch Ultra 47mm',
    brand: 'Samsung',
    category: 'Wearables',
    price: 649,
    summary:
      'Grade 4 Titanium endurance smartwatch with 590 mAh battery (up to 100h), BioActive health sensor, 10 ATM rating, and dual-frequency GPS.',
    image: PHOTO.watchWhite,
    imageAlt: 'Samsung Galaxy Watch Ultra rugged smartwatch minimal shot',
    specs: ['47mm Titanium', '590 mAh / 100h', '10 ATM + IP68', '3,000-nit'],
    detailedSpecs: [
      { label: 'Display', value: '1.5" Super AMOLED (480×480), Sapphire crystal, up to 3,000 nits peak' },
      { label: 'Processor & Memory', value: '3nm 5-core Exynos W1000 · 2GB RAM · 32GB storage' },
      { label: 'Durability', value: 'Grade 4 Titanium cushion frame · 10 ATM + IP68 · MIL-STD-810H (-20°C to 55°C)' },
      { label: 'Battery', value: '590 mAh · up to 100 hrs Power Saving / 48 hrs Exercise Power Saving' },
      { label: 'Sensors & OS', value: 'BioActive HR/ECG/BIA, Skin Temp, Barometer, Dual-freq L1+L5 GPS · Wear OS 5' },
      { label: 'Dimensions & Weight', value: '47.4 × 47.4 × 12.1 mm · 60.5 g' },
    ],
    colors: [
      { name: 'Titanium Gray', hex: '#636872' },
      { name: 'Titanium White', hex: '#E6E8ED' },
    ],
    availability: 'In stock',
    rating: '4.8',
    reviewCount: 382,
    photoCredit: 'Unsplash',
  },
  {
    id: 'apple-ipad-pro-11-m4-slate',
    name: 'iPad Pro 11" (M4)',
    brand: 'Apple',
    category: 'Wearables',
    price: 999,
    summary:
      'Ultra-thin 5.3mm Tandem OLED creative tablet driven by Apple M4, Apple Pencil Pro hover support, Thunderbolt/USB 4, and Wi-Fi 6E.',
    image: PHOTO.ipadDark,
    imageAlt: 'Apple iPad Pro 11-inch OLED tablet on dark slate surface',
    specs: ['11" Tandem OLED', 'Apple M4 Chip', '5.3mm Thin', 'Thunderbolt 4'],
    detailedSpecs: [
      { label: 'Display', value: '11" Ultra Retina XDR Tandem OLED (2420×1668, 264 ppi), 10–120Hz ProMotion, 1,600 nits peak' },
      { label: 'Chipset', value: 'Apple M4 (9-core CPU, 10-core GPU w/ ray tracing, 16-core Neural Engine)' },
      { label: 'Memory & Storage', value: '8GB RAM (256GB/512GB) or 16GB RAM (1TB/2TB)' },
      { label: 'Cameras & Audio', value: '12MP Wide + LiDAR scanner · Landscape 12MP Center Stage · 4-speaker system' },
      { label: 'Ports & Comms', value: 'Thunderbolt / USB 4 (40Gbps), Wi-Fi 6E, BT 5.3, Apple Pencil Pro ready' },
      { label: 'Dimensions & Weight', value: '249.7 × 177.5 × 5.3 mm · 444 g' },
    ],
    storageOptions: [
      { label: '256GB', deltaUsd: 0 },
      { label: '512GB', deltaUsd: 200 },
      { label: '1TB', deltaUsd: 600 },
    ],
    colors: [
      { name: 'Space Black', hex: '#1B1C20' },
      { name: 'Silver', hex: '#C6CBD6' },
    ],
    availability: 'In stock',
    rating: '4.9',
    reviewCount: 620,
    photoCredit: 'Unsplash',
  },
  {
    id: 'meta-quest-3-vision',
    name: 'Meta Quest 3 (512GB)',
    brand: 'Meta',
    category: 'Wearables',
    price: 499,
    summary:
      'Mixed-reality headset pairing Snapdragon XR2 Gen 2, sharp pancake optics, dual RGB color passthrough cameras, and Touch Plus controllers.',
    image: PHOTO.vrHeadset,
    imageAlt: 'Meta Quest 3 spatial VR headset under neon purple lighting',
    specs: ['4K+ Infinite', 'Snapdragon XR2 G2', 'Color Passthrough', '512GB Storage'],
    detailedSpecs: [
      { label: 'Display & Optics', value: 'Dual 2064×2208 LCD panels · slim pancake lenses · 110° horizontal FOV · 90/120Hz' },
      { label: 'Chipset & RAM', value: 'Qualcomm Snapdragon XR2 Gen 2 · 8GB RAM · 512GB storage' },
      { label: 'Passthrough', value: 'Dual 4MP RGB color cameras + depth projector for 18 PPD mixed reality' },
      { label: 'Battery & Audio', value: 'Approx. 2.2 hrs avg · USB-C charging · integrated 3D spatial stereo speakers' },
      { label: 'Weight', value: '515 g balanced front profile · Wi-Fi 6E' },
    ],
    colors: [{ name: 'Chalk White', hex: '#E3E5EC' }],
    availability: 'In stock',
    rating: '4.8',
    reviewCount: 540,
    photoCredit: 'Unsplash',
  },

  // Creator
  {
    id: 'sony-alpha-7-iv-camera',
    name: 'Sony Alpha 7 IV',
    brand: 'Sony',
    category: 'Creator',
    price: 2498,
    summary:
      'Full-frame 33MP hybrid mirrorless camera featuring 4K60 10-bit 4:2:2 internal video, S-Cinetone, real-time Eye AF, and 5-axis in-body stabilization.',
    image: PHOTO.cameraDark,
    imageAlt: 'Sony Alpha 7 IV mirrorless full-frame camera body and lens',
    specs: ['33MP Full-Frame', '4K60 10-bit', '5-Axis IBIS', '759 AF Points'],
    detailedSpecs: [
      { label: 'Sensor & Processor', value: '33MP Exmor R BSI Full-Frame CMOS · BIONZ XR engine' },
      { label: 'Video', value: '4K @ 60p 10-bit 4:2:2 (Super 35) · 7K oversampled 4K30p · S-Log3 & S-Cinetone' },
      { label: 'Autofocus & IBIS', value: '759 phase-detect points · Real-time Eye AF (human/animal/bird) · 5.5-stop 5-axis IBIS' },
      { label: 'Slots & Ports', value: 'Dual slots (CFexpress Type A / SD UHS-II), full-size HDMI, USB-C 10Gbps' },
      { label: 'Body & Weight', value: 'Magnesium alloy weather-sealed chassis · 658 g (with battery & card)' },
    ],
    colors: [{ name: 'Obsidian Black', hex: '#1B1C22' }],
    availability: 'In stock',
    rating: '4.9',
    reviewCount: 468,
    photoCredit: 'Unsplash',
  },
  {
    id: 'dji-mini-4-pro-drone',
    name: 'DJI Mini 4 Pro',
    brand: 'DJI',
    category: 'Creator',
    price: 759,
    summary:
      'Sub-249g foldable aerial camera with omnidirectional obstacle sensing, true vertical 4K/60fps HDR shooting, and 20 km O4 HD video link.',
    image: PHOTO.droneFlight,
    imageAlt: 'DJI Mini 4 Pro compact foldable quadcopter drone in flight',
    specs: ['249g Foldable', '4K60 HDR / 100fps', '34m Flight', 'O4 20km Link'],
    detailedSpecs: [
      { label: 'Camera', value: '1/1.3" CMOS sensor (f/1.7), 48MP stills, 4K/60fps HDR & 4K/100fps slow-mo, 10-bit D-Log M' },
      { label: 'Gimbal & Vertical', value: '3-axis motorized gimbal with true vertical 9:16 rotation' },
      { label: 'Sensing', value: 'Omnidirectional binocular vision + downward IR obstacle sensing' },
      { label: 'Transmission & Flight', value: 'O4 FHD link up to 20 km · 34 min flight time (45 min w/ Plus battery)' },
      { label: 'Weight', value: '< 249 g takeoff weight (registration-exempt in most regions)' },
    ],
    colors: [{ name: 'Aircraft Gray', hex: '#9498A3' }],
    availability: 'In stock',
    rating: '4.9',
    reviewCount: 734,
    photoCredit: 'Unsplash',
  },
  ...createExtraGadgets(PHOTO),
];

export const CATEGORIES: ('All' | GadgetCategory)[] = [
  'All',
  'Smartphones',
  'Laptops',
  'Gaming',
  'Audio',
  'Wearables',
  'Creator',
];

export const FEATURED_BRANDS: string[] = [
  'All Brands',
  'Apple',
  'Samsung',
  'Google',
  'Xiaomi',
  'Sony',
  'Nintendo',
  'Dell',
  'Lenovo',
  'HP',
  'Microsoft',
  'Razer',
  'Valve',
  'SteelSeries',
  'Logitech G',
  'ASUS ROG',
  'Bose',
  'Sennheiser',
  'Beats',
  'Marshall',
  'JBL',
  'Shure',
  'Garmin',
  'Meta',
  'Canon',
  'Fujifilm',
  'GoPro',
  'DJI',
  'Dell Alienware',
];
