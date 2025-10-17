# Design Guidelines for Slash Inventory Management System

## Design Approach: Utility-Focused Arabic Dashboard

**Selected Approach**: Material Design + Custom Arabic Business Theme
- Focus on clarity, efficiency, and data visibility
- Right-to-left (RTL) optimized layouts
- Business-oriented color palette with warm, trustworthy tones

## Core Design Elements

### A. Color Palette

**Light Mode:**
- Primary: 41 60% 35% (Warm brown #b6893b)
- Background: 38 40% 96% (Soft beige #f6f3ee)
- Surface: 40 50% 97% (Card beige #f8f5ec)
- Accent: 48 89% 46% (Gold #eab308)
- Success: 142 71% 45% (Green for profit)
- Danger: 0 84% 60% (Red for losses)
- Text Primary: 30 38% 18% (Dark brown #3b2f1e)
- Text Secondary: 30 25% 35%

**Dark Mode:**
- Primary: 45 85% 85% (Light gold #ffecc7)
- Background: 240 3% 9% (Dark gray #18181b)
- Surface: 240 5% 14% (Card dark #23232a)
- Accent: 41 60% 48% (Muted gold #b6893b)
- Borders: 41 40% 50%

### B. Typography

**Font Stack**: 'Tajawal', 'Cairo', 'Noto Kufi Arabic', Arial, sans-serif

**Hierarchy:**
- Headers (h1): text-xl font-bold (20px, 700)
- Section Titles (h2): text-lg font-bold (18px, 700)
- Card Titles (h3): text-base font-bold (16px, 700)
- Body Text: text-base font-medium (16px, 500)
- Table Text: text-sm font-medium (14px, 500)
- Captions: text-xs (12px)

**Arabic Optimizations:**
- Letter-spacing: 0.01em for better readability
- Line-height: 1.7 for Arabic text comfort
- Text-shadow: subtle shadows for depth (0 1px 2px rgba(0,0,0,0.1))

### C. Layout System

**Spacing Units** (Tailwind):
- Core spacing: 2, 3, 4, 6, 8 (8px, 12px, 16px, 24px, 32px)
- Section padding: py-4 to py-6 (16px-24px)
- Component gaps: gap-2, gap-4 (8px, 16px)
- Container: p-4 to p-6 (16px-24px)

**Grid System:**
- Products: grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- Stats Cards: grid-cols-1 sm:grid-cols-2 lg:grid-cols-4
- Max container width: max-w-7xl mx-auto

### D. Component Library

**Header:**
- Centered logo + text layout
- Height: h-16, background: beige (#f3e9d2)
- Logo: 48x48px rounded with subtle shadow
- Text: text-xl font-bold

**Product Cards:**
- Background: white/beige (#fffdfa)
- Border: 1.5px solid with subtle shadow
- Hover: translateY(-4px) + scale(1.02) + glow effect
- Image: 200x200px, rounded-lg, centered
- Padding: p-4
- Button group: flex gap-2 flex-wrap

**Tables:**
- Background: surface color
- Header: darker beige/gray background
- Row hover: lighter background transition
- Borders: minimal, focus on rows
- Responsive: overflow-x-auto wrapper

**Modals:**
- Backdrop: bg-black bg-opacity-40
- Container: max-w-md, max-h-90vh, rounded-lg
- Border: 1.5px accent color
- Animation: fadeIn 0.25s
- Overflow: overflow-y-auto for long forms

**Buttons:**
- Primary (Add): bg-green-600, hover:scale(1.05)
- Secondary (Edit): bg-blue-700
- Accent (Sale): bg-yellow-600
- Danger (Delete): bg-red-600 with gradient
- All buttons: font-bold, rounded, px-3 py-1 (small) or px-4 py-2 (large)

**Form Inputs:**
- Border: 2px solid accent color
- Background: surface color
- Focus: ring effect with accent color
- Padding: px-3 py-2
- Font: font-medium

**Alert Boxes:**
- Success: green background (#d1fae5), left border (4px)
- Error: red background (#fee2e2), left border (4px)
- Position: fixed top or inline
- Auto-dismiss: 3s timeout

**Search Bar:**
- Prominent positioning
- Width: full on mobile, auto on desktop
- Icon: optional search icon inside
- Border: 2px accent color

### E. Data Visualization

**Profit Display:**
- Positive: text-green-600, bold
- Negative: text-red-600, bold
- Cards with colored backgrounds for quick scanning

**Statistics Cards:**
- Large number display (text-2xl font-bold)
- Icon + label combination
- Colored borders for categories
- Grid layout for multiple stats

**Inventory Alerts:**
- Low stock: yellow/orange warning
- Out of stock: red alert
- Position: top of products section
- Icon: ⚠️ emoji

### F. Responsive Behavior

**Breakpoints:**
- Mobile (base): single column, stacked layout
- Tablet (md: 768px): 2-column grids
- Desktop (lg: 1024px): 3-column grids, full features

**Mobile Optimizations:**
- Larger touch targets (min 44px)
- Simplified navigation
- Collapsible sections
- Bottom-fixed action buttons where appropriate

### G. Animations & Interactions

**Transitions:**
- Hover effects: 0.2s ease
- Modal animations: fadeIn 0.25s
- Button transforms: scale(1.05) on hover
- Card elevations: translateY(-4px)

**Micro-interactions:**
- Input focus rings
- Button press feedback
- Loading states (if applicable)
- Success/error feedback

### H. Accessibility

**RTL Support:**
- All layouts mirror for Arabic
- Text alignment: right
- Directional properties: reversed

**Contrast:**
- Minimum 4.5:1 for body text
- 3:1 for large text and icons
- High contrast in dark mode

**Focus States:**
- Visible focus rings on all interactive elements
- Keyboard navigation support
- Semantic HTML structure

## Images

**Logo/Branding:**
- Placement: Header center, 48x48px
- Style: Rounded, border, shadow
- URL: https://i.ibb.co/1tqrtNrr/logo.png

**Product Images:**
- Size: 200x200px (fixed aspect ratio)
- Placeholder: https://via.placeholder.com/150
- Border: 2px accent color
- Style: object-cover, rounded-lg, centered
- Upload: Support file input with base64 conversion

**No Hero Image** - This is a utility dashboard, focus on immediate data visibility.