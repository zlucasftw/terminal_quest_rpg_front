import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Character } from '../../../core/models/character.model';
import { CharacterAvatarComponent } from '../character-avatar/character-avatar.component';

@Component({
  selector: 'app-character-stats',
  standalone: true,
  imports: [CommonModule, CharacterAvatarComponent],
  template: `
    <div *ngIf="character" class="terminal-window border border-terminal-border p-4">
      <!-- Header -->
      <div class="flex items-center space-x-4 mb-4">
        <app-character-avatar
          [characterName]="character.name"
          [characterRace]="character.race"
          [characterClass]="character.character_class || character.class || ''"
          [size]="'large'"
          [usePixelArt]="true"
          [showClassIcon]="true">
        </app-character-avatar>
        <div>
          <h3 class="text-xl font-bold text-terminal-accent">{{ (character.name || '') | uppercase }}</h3>
          <p class="text-terminal-text">{{ (character.race || '') | uppercase }} {{ (character.character_class || character.class || '') | uppercase }}</p>
        </div>
      </div>

      <!-- Description -->
      <div *ngIf="character.description" class="mb-4">
        <div class="text-terminal-accent font-bold mb-2">DESCRIÇÃO:</div>
        <div class="text-terminal-text">{{ character.description }}</div>
      </div>

      <!-- Attributes -->
      <div class="grid grid-cols-3 md:grid-cols-5 gap-2 text-xs mb-3">
        <div class="text-center p-2 border border-terminal-border min-w-0">
          <div class="text-terminal-accent font-bold text-[10px] md:text-xs leading-tight truncate whitespace-nowrap px-1">MUTAÇÃO</div>
          <div class="text-terminal-text text-base">{{ getAttr('mutacao') }}</div>
        </div>
        <div class="text-center p-2 border border-terminal-border min-w-0">
          <div class="text-terminal-accent font-bold text-[10px] md:text-xs leading-tight truncate whitespace-nowrap px-1">SABEDORIA</div>
          <div class="text-terminal-text text-base">{{ getAttr('sabedoria') }}</div>
        </div>
        <div class="text-center p-2 border border-terminal-border min-w-0">
          <div class="text-terminal-accent font-bold text-[10px] md:text-xs leading-tight truncate whitespace-nowrap px-1">RESISTÊNCIA</div>
          <div class="text-terminal-text text-base">{{ getAttr('resistencia') }}</div>
        </div>
        <div class="text-center p-2 border border-terminal-border min-w-0">
          <div class="text-terminal-accent font-bold text-[10px] md:text-xs leading-tight truncate whitespace-nowrap px-1">FÚRIA</div>
          <div class="text-terminal-text text-base">{{ getAttr('furia') }}</div>
        </div>
        <div class="text-center p-2 border border-terminal-border min-w-0">
          <div class="text-terminal-accent font-bold text-[10px] md:text-xs leading-tight truncate whitespace-nowrap px-1">AGILIDADE</div>
          <div class="text-terminal-text text-base">{{ getAttr('agilidade') }}</div>
        </div>
      </div>

      <!-- Meta -->
      <div class="text-xs text-terminal-muted mt-4">
        <div *ngIf="character.created_at">Criado: {{ character.created_at | date:'short' }}</div>
        <div *ngIf="character.updated_at">Última modificação: {{ character.updated_at | date:'short' }}</div>
      </div>
    </div>
  `,
  styles: []
})
export class CharacterStatsComponent {
  @Input() character: Character | null = null;

  getAttr(key: 'mutacao' | 'resistencia' | 'furia' | 'agilidade' | 'sabedoria'): number | string {
    const a: any = this.character?.attributes || {};

    const pick = (...keys: (string | undefined)[]): any => {
      for (const k of keys) {
        if (k && a[k] !== undefined && a[k] !== null) return a[k];
      }
      return undefined;
    };

    let value: any;
    switch (key) {
      case 'mutacao':
        value = pick('mutacao', 'mutação', 'mutation', 'forca', 'força', 'strength');
        break;
      case 'resistencia':
        value = pick('resistencia', 'resistência', 'resistance', 'constitution');
        break;
      case 'furia':
        value = pick('furia', 'fúria', 'fury', 'rage', 'charisma');
        break;
      case 'agilidade':
        value = pick('agilidade', 'agility', 'dexterity');
        break;
      case 'sabedoria':
        value = pick('sabedoria', 'sabidoria', 'wisdom', 'intelligence');
        break;
    }

    // Default to 0 when undefined to avoid empty UI
    if (value === undefined || value === null || value === '') return 0;
    return value;
  }
}
