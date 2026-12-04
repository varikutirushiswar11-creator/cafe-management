export type OrderStatus =
  | 'PENDING_CONFIRMATION'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY'
  | 'COMPLETED'
  | 'REJECTED';

export type DietaryType = 'veg' | 'non_veg' | 'vegan';

export type ChangedBy = 'customer' | 'merchant' | 'kitchen';

export interface Cafe {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  location: string;
  openingHours: string;
  isOpen: boolean;
  currency: string;
  taxRate: number; // e.g., 0.05 for 5% GST
  heroImageUrl: string;
}

export interface CafeTable {
  id: string;
  cafeId: string;
  tableNumber: string; // e.g., "T01"
  displayName: string; // e.g., "Table 01"
  zone: string; // e.g., "Window Lounge", "Courtyard", "Main Bar"
  capacity: number;
  qrToken: string;
  isActive: boolean;
}

export interface MenuCategory {
  id: string;
  cafeId: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export interface CustomizationOption {
  id: string;
  label: string;
  priceDelta: number;
}

export interface CustomizationGroup {
  id: string;
  name: string; // e.g., "Milk", "Size", "Roast"
  required: boolean;
  options: CustomizationOption[];
}

export interface AddOnOption {
  id: string;
  label: string;
  price: number;
}

export interface MenuItem {
  id: string;
  cafeId: string;
  categoryId: string;
  name: string;
  description: string;
  price: number; // INR
  imageUrl: string;
  preparationTime: number; // minutes
  dietaryType: DietaryType;
  isAvailable: boolean;
  isBestSeller: boolean;
  isFeatured: boolean;
  isSeasonal: boolean;
  customizations: CustomizationGroup[];
  addOns: AddOnOption[];
  sortOrder: number;
}

export interface SelectedCustomization {
  groupName: string;
  optionLabel: string;
  priceDelta: number;
}

export interface CartItem {
  cartItemId: string;
  menuItem: MenuItem;
  quantity: number;
  selectedCustomizations: SelectedCustomization[];
  selectedAddOns: AddOnOption[];
  specialInstructions: string;
  unitPriceWithExtras: number;
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string | null;
  itemName: string;
  quantity: number;
  unitPrice: number;
  customizations: SelectedCustomization[];
  addOns: AddOnOption[];
  specialInstructions?: string;
  lineTotal: number;
}

export interface OrderStatusHistoryEntry {
  id: string;
  orderId: string;
  previousStatus: OrderStatus | null;
  newStatus: OrderStatus;
  changedBy: ChangedBy;
  note?: string;
  changedAt: string;
}

export interface Order {
  id: string;
  cafeId: string;
  tableId: string;
  tableNumber: string;
  orderNumber: number;
  customerName?: string;
  accessToken: string;
  status: OrderStatus;
  rejectionReason?: string;
  specialInstructions?: string;
  subtotal: number;
  tax: number;
  total: number;
  estimatedPrepTime: number;
  isDemo: boolean;
  createdAt: string;
  confirmedAt?: string;
  preparingAt?: string;
  readyAt?: string;
  completedAt?: string;
  rejectedAt?: string;
  items: OrderItem[];
  history: OrderStatusHistoryEntry[];
}

export interface CreateOrderInput {
  cafeId: string;
  tableId: string;
  tableNumber: string;
  customerName?: string;
  specialInstructions?: string;
  items: {
    menuItemId: string;
    itemName: string;
    quantity: number;
    unitPrice: number;
    customizations: SelectedCustomization[];
    addOns: AddOnOption[];
    specialInstructions?: string;
    lineTotal: number;
  }[];
  subtotal: number;
  tax: number;
  total: number;
  estimatedPrepTime: number;
}
