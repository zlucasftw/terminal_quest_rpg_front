import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

interface InventoryItem {
  item_name: string;
  type: string;
  quantity: number;
  weight?: number;
  value?: number;
}

interface InventoryItemWithIcon extends InventoryItem {
  icon: string;
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
}

@Component({
  selector: 'app-inventory-display',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="inventory-container terminal-window border border-terminal-border">
      <div class="inventory-header terminal-title-bar bg-terminal-border p-2">
        <span class="text-terminal-accent font-bold text-sm">INVENTORY.DAT</span>
        <span class="text-terminal-muted text-xs ml-2">{{ items.length }}/{{ maxSlots }} slots</span>
      </div>
      
      <div class="inventory-content p-3">
        <!-- Empty state -->
        <div *ngIf="items.length === 0" class="empty-inventory text-center py-8">
          <div class="pixel-icon text-4xl mb-2">📦</div>
          <div class="text-terminal-muted">INVENTORY_EMPTY</div>
          <div class="text-xs text-terminal-muted mt-1">No items found</div>
        </div>

        <!-- Inventory grid -->
        <div *ngIf="items.length > 0" class="inventory-grid">
          <div *ngFor="let item of itemsWithIcons; let i = index" 
               class="inventory-slot"
               [class]="'rarity-' + item.rarity"
               [title]="getItemTooltip(item)">
            
            <!-- Item icon -->
            <div class="item-icon">
              <span class="pixel-icon">{{ item.icon }}</span>
            </div>
            
            <!-- Item quantity -->
            <div *ngIf="item.quantity > 1" class="item-quantity">
              {{ item.quantity }}
            </div>
            
            <!-- Item name (on hover/mobile) -->
            <div class="item-name">
              {{ item.item_name }}
            </div>
          </div>
          
          <!-- Empty slots -->
          <div *ngFor="let slot of emptySlots" 
               class="inventory-slot empty-slot">
            <div class="slot-background"></div>
          </div>
        </div>

        <!-- Inventory stats -->
        <div *ngIf="showStats" class="inventory-stats mt-3 pt-3 border-t border-terminal-border">
          <div class="stats-grid text-xs">
            <div class="stat-item">
              <span class="text-terminal-accent">TOTAL_ITEMS:</span>
              <span class="text-terminal-text">{{ getTotalItemCount() }}</span>
            </div>
            <div class="stat-item">
              <span class="text-terminal-accent">UNIQUE_ITEMS:</span>
              <span class="text-terminal-text">{{ items.length }}</span>
            </div>
            <div class="stat-item">
              <span class="text-terminal-accent">WEIGHT:</span>
              <span class="text-terminal-text">{{ getTotalWeight() }}kg</span>
            </div>
            <div class="stat-item">
              <span class="text-terminal-accent">VALUE:</span>
              <span class="text-terminal-warning">{{ getTotalValue() }}g</span>
            </div>
          </div>
        </div>

        <!-- Item categories filter -->
        <div *ngIf="showFilters" class="inventory-filters mt-3 pt-3 border-t border-terminal-border">
          <div class="text-terminal-accent text-xs mb-2">FILTER_BY_TYPE:</div>
          <div class="filter-buttons">
            <button *ngFor="let category of categories"
                    class="filter-button"
                    [class.active]="selectedCategory === category"
                    (click)="selectCategory(category)">
              {{ category.toUpperCase() }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .inventory-container {
      background: rgba(26, 26, 26, 0.95);
      font-family: 'VT323', 'Share Tech Mono', 'Courier New', monospace;
    }

    .inventory-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(60px, 1fr));
      gap: 4px;
      max-height: 300px;
      overflow-y: auto;
    }

    .inventory-slot {
      position: relative;
      width: 60px;
      height: 60px;
      border: 2px solid #404040;
      background: rgba(26, 26, 26, 0.8);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .inventory-slot:hover {
      border-color: #ff8c00;
      background: rgba(255, 140, 0, 0.1);
    }

    .inventory-slot.rarity-common {
      border-color: #888888;
    }

    .inventory-slot.rarity-uncommon {
      border-color: #00ff00;
      box-shadow: 0 0 4px rgba(0, 255, 0, 0.3);
    }

    .inventory-slot.rarity-rare {
      border-color: #0080ff;
      box-shadow: 0 0 4px rgba(0, 128, 255, 0.3);
    }

    .inventory-slot.rarity-epic {
      border-color: #8000ff;
      box-shadow: 0 0 4px rgba(128, 0, 255, 0.3);
    }

    .inventory-slot.rarity-legendary {
      border-color: #ff8000;
      box-shadow: 0 0 6px rgba(255, 128, 0, 0.5);
      animation: legendary-glow 2s ease-in-out infinite alternate;
    }

    @keyframes legendary-glow {
      from { box-shadow: 0 0 6px rgba(255, 128, 0, 0.5); }
      to { box-shadow: 0 0 12px rgba(255, 128, 0, 0.8); }
    }

    .empty-slot {
      border-style: dashed;
      border-color: #333333;
      background: rgba(26, 26, 26, 0.3);
    }

    .slot-background {
      width: 100%;
      height: 100%;
      background-image: 
        linear-gradient(45deg, transparent 40%, rgba(64, 64, 64, 0.1) 50%, transparent 60%),
        linear-gradient(-45deg, transparent 40%, rgba(64, 64, 64, 0.1) 50%, transparent 60%);
      background-size: 8px 8px;
    }

    .item-icon {
      position: relative;
      z-index: 2;
    }

    .pixel-icon {
      font-size: 24px;
      filter: drop-shadow(1px 1px 0px rgba(0, 0, 0, 0.8));
    }

    .item-quantity {
      position: absolute;
      bottom: 2px;
      right: 2px;
      background: rgba(255, 140, 0, 0.9);
      color: #1a1a1a;
      font-size: 10px;
      font-weight: bold;
      padding: 1px 3px;
      border-radius: 2px;
      min-width: 12px;
      text-align: center;
      z-index: 3;
    }

    .item-name {
      position: absolute;
      bottom: -25px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(26, 26, 26, 0.95);
      color: #ff8c00;
      font-size: 10px;
      padding: 2px 4px;
      border: 1px solid #404040;
      border-radius: 2px;
      white-space: nowrap;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s ease;
      z-index: 10;
    }

    .inventory-slot:hover .item-name {
      opacity: 1;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }

    .stat-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .filter-buttons {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }

    .filter-button {
      padding: 4px 8px;
      border: 1px solid #404040;
      background: transparent;
      color: #ffb000;
      font-size: 10px;
      font-family: inherit;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .filter-button:hover {
      border-color: #ff8c00;
      background: rgba(255, 140, 0, 0.1);
    }

    .filter-button.active {
      border-color: #ff8c00;
      background: rgba(255, 140, 0, 0.2);
      color: #ff8c00;
    }

    .empty-inventory {
      color: #888888;
    }

    /* Scrollbar styling */
    .inventory-grid::-webkit-scrollbar {
      width: 6px;
    }

    .inventory-grid::-webkit-scrollbar-track {
      background: #1a1a1a;
    }

    .inventory-grid::-webkit-scrollbar-thumb {
      background: #404040;
      border-radius: 3px;
    }

    .inventory-grid::-webkit-scrollbar-thumb:hover {
      background: #ff8c00;
    }
  `]
})
export class InventoryDisplayComponent {
  @Input() items: InventoryItem[] = [];
  @Input() maxSlots = 30;
  @Input() showStats = true;
  @Input() showFilters = false;

  selectedCategory = 'all';
  categories: string[] = ['all'];

  get itemsWithIcons(): InventoryItemWithIcon[] {
    return this.items
      .filter(item => this.selectedCategory === 'all' || item.type === this.selectedCategory)
      .map(item => ({
        ...item,
        icon: this.getItemIcon(item),
        rarity: this.getItemRarity(item)
      }));
  }

  get emptySlots(): number[] {
    const usedSlots = this.itemsWithIcons.length;
    const emptyCount = Math.max(0, this.maxSlots - usedSlots);
    return Array(emptyCount).fill(0).map((_, i) => i);
  }

  ngOnInit(): void {
    this.updateCategories();
  }

  ngOnChanges(): void {
    this.updateCategories();
  }

  private updateCategories(): void {
    const types = [...new Set(this.items.map(item => item.type))];
    this.categories = ['all', ...types.sort()];
  }

  private getItemIcon(item: InventoryItem): string {
    // Map item types to pixel art style icons
    const iconMap: { [key: string]: string } = {
      // Weapons
      'sword': '⚔️',
      'axe': '🪓',
      'bow': '🏹',
      'staff': '🔮',
      'dagger': '🗡️',
      'mace': '🔨',
      'spear': '🔱',
      
      // Armor
      'helmet': '⛑️',
      'armor': '🛡️',
      'boots': '🥾',
      'gloves': '🧤',
      'shield': '🛡️',
      
      // Consumables
      'potion': '🧪',
      'food': '🍖',
      'scroll': '📜',
      'key': '🗝️',
      
      // Materials
      'ore': '⛏️',
      'gem': '💎',
      'wood': '🪵',
      'cloth': '🧵',
      
      // Misc
      'coin': '🪙',
      'book': '📚',
      'tool': '🔧',
      'misc': '📦'
    };

    // Try to match by item type first
    if (iconMap[item.type.toLowerCase()]) {
      return iconMap[item.type.toLowerCase()];
    }

    // Try to match by item name keywords
    const name = item.item_name.toLowerCase();
    for (const [key, icon] of Object.entries(iconMap)) {
      if (name.includes(key)) {
        return icon;
      }
    }

    // Default icon
    return '📦';
  }

  private getItemRarity(item: InventoryItem): 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' {
    const name = item.item_name.toLowerCase();
    
    // Simple rarity detection based on keywords
    if (name.includes('legendary') || name.includes('artifact')) return 'legendary';
    if (name.includes('epic') || name.includes('masterwork')) return 'epic';
    if (name.includes('rare') || name.includes('enchanted')) return 'rare';
    if (name.includes('uncommon') || name.includes('fine')) return 'uncommon';
    
    return 'common';
  }

  selectCategory(category: string): void {
    this.selectedCategory = category;
  }

  getTotalItemCount(): number {
    return this.items.reduce((total, item) => total + item.quantity, 0);
  }

  getTotalWeight(): number {
    // Simple weight calculation - could be more sophisticated
    return this.items.reduce((total, item) => {
      const baseWeight = this.getItemWeight(item);
      return total + (baseWeight * item.quantity);
    }, 0);
  }

  getTotalValue(): number {
    // Simple value calculation - could be more sophisticated
    return this.items.reduce((total, item) => {
      const baseValue = this.getItemValue(item);
      return total + (baseValue * item.quantity);
    }, 0);
  }

  getItemTooltip(item: InventoryItemWithIcon): string {
    const weight = this.getItemWeight(item);
    const value = this.getItemValue(item);
    
    return `${item.item_name}\nType: ${item.type}\nQuantity: ${item.quantity}\nWeight: ${weight}kg\nValue: ${value}g\nRarity: ${item.rarity}`;
  }

  private getItemWeight(item: InventoryItem): number {
    // Simple weight calculation based on item type
    const weightMap: { [key: string]: number } = {
      'sword': 3.0,
      'axe': 4.0,
      'bow': 2.0,
      'staff': 1.5,
      'dagger': 1.0,
      'armor': 15.0,
      'helmet': 3.0,
      'boots': 2.0,
      'shield': 5.0,
      'potion': 0.5,
      'food': 1.0,
      'scroll': 0.1,
      'gem': 0.2,
      'coin': 0.01
    };

    return weightMap[item.type.toLowerCase()] || 1.0;
  }

  private getItemValue(item: InventoryItem): number {
    // Simple value calculation based on item type and rarity
    const baseValues: { [key: string]: number } = {
      'sword': 50,
      'axe': 40,
      'bow': 60,
      'staff': 80,
      'dagger': 25,
      'armor': 100,
      'helmet': 30,
      'boots': 20,
      'shield': 45,
      'potion': 10,
      'food': 5,
      'scroll': 15,
      'gem': 100,
      'coin': 1
    };

    const baseValue = baseValues[item.type.toLowerCase()] || 10;
    const rarity = this.getItemRarity(item);
    
    const rarityMultipliers = {
      'common': 1,
      'uncommon': 2,
      'rare': 5,
      'epic': 10,
      'legendary': 25
    };

    return Math.floor(baseValue * rarityMultipliers[rarity]);
  }
}