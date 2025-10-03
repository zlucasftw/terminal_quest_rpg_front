import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-character-avatar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="character-avatar pixel-art" 
         [class]="'size-' + size"
         [style.background-color]="getBackgroundColor()">
      <div class="avatar-content">
        <!-- Character initial or pixel art representation -->
        <div *ngIf="!usePixelArt" class="character-initial">
          {{ getCharacterInitial() }}
        </div>
        
        <!-- Simple pixel art representation -->
        <div *ngIf="usePixelArt" class="pixel-character">
          <div class="pixel-row">
            <div class="pixel" [style.background-color]="getHairColor()"></div>
            <div class="pixel" [style.background-color]="getHairColor()"></div>
            <div class="pixel" [style.background-color]="getHairColor()"></div>
          </div>
          <div class="pixel-row">
            <div class="pixel" [style.background-color]="getSkinColor()"></div>
            <div class="pixel" [style.background-color]="getSkinColor()"></div>
            <div class="pixel" [style.background-color]="getSkinColor()"></div>
          </div>
          <div class="pixel-row">
            <div class="pixel" [style.background-color]="getArmorColor()"></div>
            <div class="pixel" [style.background-color]="getArmorColor()"></div>
            <div class="pixel" [style.background-color]="getArmorColor()"></div>
          </div>
        </div>

        <!-- Class icon overlay -->
        <div class="class-icon" *ngIf="showClassIcon">
          {{ getClassIcon() }}
        </div>
      </div>
    </div>
  `,
  styles: [`
    .character-avatar {
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px solid #404040;
      position: relative;
      image-rendering: pixelated;
      image-rendering: -moz-crisp-edges;
      image-rendering: -webkit-crisp-edges;
      image-rendering: crisp-edges;
    }

    .size-small {
      width: 32px;
      height: 32px;
    }

    .size-medium {
      width: 48px;
      height: 48px;
    }

    .size-large {
      width: 64px;
      height: 64px;
    }

    .size-xl {
      width: 96px;
      height: 96px;
    }

    .avatar-content {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
    }

    .character-initial {
      font-family: 'VT323', monospace;
      font-weight: bold;
      color: #ffb000;
      font-size: 1.2em;
    }

    .size-small .character-initial {
      font-size: 0.8em;
    }

    .size-large .character-initial {
      font-size: 1.5em;
    }

    .size-xl .character-initial {
      font-size: 2em;
    }

    .pixel-character {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }

    .pixel-row {
      display: flex;
      gap: 1px;
    }

    .pixel {
      width: 4px;
      height: 4px;
      border: 1px solid rgba(255, 176, 0, 0.2);
    }

    .size-large .pixel {
      width: 6px;
      height: 6px;
    }

    .size-xl .pixel {
      width: 8px;
      height: 8px;
    }

    .class-icon {
      position: absolute;
      bottom: -2px;
      right: -2px;
      background: #1a1a1a;
      border: 1px solid #ffb000;
      border-radius: 50%;
      width: 16px;
      height: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      color: #ffb000;
    }

    .size-small .class-icon {
      width: 12px;
      height: 12px;
      font-size: 8px;
    }

    .size-large .class-icon,
    .size-xl .class-icon {
      width: 20px;
      height: 20px;
      font-size: 12px;
    }
  `]
})
export class CharacterAvatarComponent {
  @Input() characterName = '';
  @Input() characterRace = '';
  @Input() characterClass = '';
  @Input() size: 'small' | 'medium' | 'large' | 'xl' = 'medium';
  @Input() usePixelArt = false;
  @Input() showClassIcon = false;

  getCharacterInitial(): string {
    const name = (this.characterName || '').toString();
    return (name.charAt(0) || '?').toUpperCase();
  }

  getBackgroundColor(): string {
    // Generate background color based on character name
    const colors = ['#2d2d2d', '#3d3d3d', '#4d4d4d', '#5d5d5d'];
    const name = (this.characterName || '').toString();
    const index = name.length % colors.length;
    return colors[index];
  }

  getHairColor(): string {
    // Generate hair color based on race
    const raceColors: { [key: string]: string } = {
      'human': '#8B4513',
      'elf': '#FFD700',
      'dwarf': '#A0522D',
      'halfling': '#D2691E'
    };
    const race = (this.characterRace || '').toString().toLowerCase();
    return raceColors[race] || '#8B4513';
  }

  getSkinColor(): string {
    // Generate skin color based on race
    const raceColors: { [key: string]: string } = {
      'human': '#FDBCB4',
      'elf': '#E6E6FA',
      'dwarf': '#DEB887',
      'halfling': '#F5DEB3'
    };
    const race = (this.characterRace || '').toString().toLowerCase();
    return raceColors[race] || '#FDBCB4';
  }

  getArmorColor(): string {
    // Generate armor color based on class
    const classColors: { [key: string]: string } = {
      'warrior': '#708090',
      'mage': '#4B0082',
      'rogue': '#2F4F4F',
      'cleric': '#FFD700'
    };
    const klass = (this.characterClass || '').toString().toLowerCase();
    return classColors[klass] || '#708090';
  }

  getClassIcon(): string {
    // Get class icon symbol
    const classIcons: { [key: string]: string } = {
      'warrior': '⚔',
      'mage': '🔮',
      'rogue': '🗡',
      'cleric': '✚'
    };
    const klass = (this.characterClass || '').toString().toLowerCase();
    return classIcons[klass] || '?';
  }
}
