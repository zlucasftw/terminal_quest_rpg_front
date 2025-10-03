import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CharacterService } from '../../../core/services/character.service';
import { Character } from '../../../core/models/character.model';
import { CharacterAvatarComponent } from '../character-avatar/character-avatar.component';

@Component({
  selector: 'app-character-selector',
  standalone: true,
  imports: [CommonModule, CharacterAvatarComponent],
  template: `
    <div class="character-selector">
      <div class="mb-4">
        <h3 class="text-terminal-accent font-bold mb-2">
          <span class="prompt">SELECIONE O PERSONAGEM PARA A AVENTURA:</span>
        </h3>
        <p class="text-terminal-text text-sm">
          Escolha um personagem para iniciar sua campanha
        </p>
      </div>

      <div *ngIf="isLoading" class="text-center py-8">
        <p class="text-terminal-text">
          <span class="cursor">CARREGANDO PERSONAGENS...</span>
        </p>
      </div>

      <div *ngIf="errorMessage" class="text-terminal-error mb-4">
        ERRO: {{ errorMessage }}
      </div>

      <div *ngIf="!isLoading && characters.length === 0" class="text-center py-8">
        <p class="text-terminal-text mb-4">
          NENHUM PERSONAGEM DISPONÍVEL
        </p>
        <p class="text-terminal-text text-sm">
          Crie um personagem primeiro para começar sua aventura
        </p>
      </div>

      <div *ngIf="!isLoading && characters.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div *ngFor="let character of characters; trackBy: trackByCharacterId" 
             class="character-card terminal-window border p-4 cursor-pointer transition-all duration-200"
             [class.border-terminal-accent]="isSelected(character)"
             [class.border-terminal-border]="!isSelected(character)"
             [class.bg-terminal-accent]="isSelected(character)"
             [class.bg-opacity-10]="isSelected(character)"
             (click)="selectCharacter(character)">
          
          <div class="flex flex-col items-center space-y-3">
            <!-- Character Avatar -->
            <app-character-avatar 
              [characterName]="character.name"
              [characterRace]="character.race"
              [characterClass]="character.character_class"
              [size]="'large'"
              [usePixelArt]="true"
              [showClassIcon]="true">
            </app-character-avatar>

            <!-- Character Info -->
            <div class="text-center">
              <h4 class="text-terminal-accent font-bold text-lg">
                {{ character.name.toUpperCase() }}
              </h4>
              <p class="text-terminal-text text-sm">
                {{ character.race.toUpperCase() }} {{ character.character_class.toUpperCase() }}
              </p>
              <p *ngIf="character.description" class="text-terminal-muted text-xs mt-1">
                {{ character.description }}
              </p>
            </div>

            <!-- Quick Stats -->
            <div class="w-full space-y-1">
              <div class="flex justify-between text-xs">
                <span class="text-terminal-accent">MUTAÇÃO:</span>
                <span class="text-terminal-text">{{ character.attributes.mutacao }}</span>
              </div>
              <div class="flex justify-between text-xs">
                <span class="text-terminal-accent">SABEDORIA:</span>
                <span class="text-terminal-text">{{ character.attributes.sabedoria }}</span>
              </div>
              <div class="flex justify-between text-xs">
                <span class="text-terminal-accent">RESISTÊNCIA:</span>
                <span class="text-terminal-text">{{ character.attributes.resistencia }}</span>
              </div>
              <div class="flex justify-between text-xs">
                <span class="text-terminal-accent">FÚRIA:</span>
                <span class="text-terminal-text">{{ character.attributes.furia }}</span>
              </div>
              <div class="flex justify-between text-xs">
                <span class="text-terminal-accent">AGILIDADE:</span>
                <span class="text-terminal-text">{{ character.attributes.agilidade }}</span>
              </div>
            </div>

            <!-- Selection Indicator -->
            <div *ngIf="isSelected(character)" 
                 class="text-terminal-accent text-sm font-bold">
              ▶ SELECTED ◀
            </div>
          </div>
        </div>
      </div>

      <!-- Selected Character Actions -->
      <div *ngIf="selectedCharacter" class="mt-6 border-t border-terminal-border pt-4">
        <div class="flex justify-between items-center">
          <div class="text-terminal-text">
            <span class="text-terminal-accent">SELECIONADO:</span> 
            {{ selectedCharacter.name.toUpperCase() }}
          </div>
          <div class="space-x-2">
            <button (click)="clearSelection()" class="btn-terminal text-sm">
              [LIMPAR]
            </button>
            <button (click)="confirmSelection()" class="btn-terminal text-sm">
              [CONFIRMAR SELEÇÃO]
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .character-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 8px rgba(255, 176, 0, 0.2);
    }

    .character-card.border-terminal-accent {
      box-shadow: 0 0 10px rgba(255, 140, 0, 0.3);
    }

    .text-terminal-error {
      color: #ff6b6b;
    }
  `]
})
export class CharacterSelectorComponent implements OnInit {
  @Input() preselectedCharacterId?: string;
  @Output() characterSelected = new EventEmitter<Character | null>();
  @Output() selectionConfirmed = new EventEmitter<Character>();

  characters: Character[] = [];
  selectedCharacter: Character | null = null;
  isLoading = false;
  errorMessage = '';

  constructor(private characterService: CharacterService) {}

  ngOnInit(): void {
    this.loadCharacters();
  }

  loadCharacters(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.characterService.getCharacters().subscribe({
      next: (characters) => {
        this.characters = characters;
        this.isLoading = false;
        
        // Auto-select preselected character if provided
        if (this.preselectedCharacterId) {
          const preselected = characters.find(c => c.id === this.preselectedCharacterId);
          if (preselected) {
            this.selectCharacter(preselected);
          }
        }
      },
      error: (error) => {
        this.errorMessage = error.message || 'Failed to load characters';
        this.isLoading = false;
      }
    });
  }

  selectCharacter(character: Character): void {
    this.selectedCharacter = character;
    this.characterSelected.emit(character);
  }

  clearSelection(): void {
    this.selectedCharacter = null;
    this.characterSelected.emit(null);
  }

  confirmSelection(): void {
    if (this.selectedCharacter) {
      this.selectionConfirmed.emit(this.selectedCharacter);
    }
  }

  trackByCharacterId(index: number, character: Character): string {
    return character.id ?? character.name;
  }

  isSelected(character: Character): boolean {
    if (!this.selectedCharacter) {
      return false;
    }

    const selectedIdentifier = this.selectedCharacter.id ?? this.selectedCharacter.name;
    const currentIdentifier = character.id ?? character.name;
    return selectedIdentifier === currentIdentifier;
  }
}
