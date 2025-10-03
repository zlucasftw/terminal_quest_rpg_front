import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { CharacterService } from '../../../core/services/character.service';
import { Character } from '../../../core/models/character.model';
import { CharacterAvatarComponent } from '../../../shared/components/character-avatar/character-avatar.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-character-list',
  standalone: true,
  imports: [CommonModule, RouterModule, CharacterAvatarComponent, ConfirmDialogComponent],
  template: `
    <div class="terminal-window p-6 fade-in">
      <div class="flex justify-between items-center mb-6">
        <h1 class="text-2xl font-bold text-terminal-accent">
          <span class="prompt">LISTA DE PERSONAGENS</span>
        </h1>
        <a routerLink="/characters/create" class="btn-terminal">[CRIAR NOVO PERSONAGEM]</a>
      </div>

      <div *ngIf="isLoading" class="text-center py-8">
        <p class="text-terminal-text"><span class="cursor">CARREGANDO PERSONAGENS...</span></p>
      </div>

      <div *ngIf="errorMessage" class="text-terminal-error mb-4">ERRO: {{ errorMessage }}</div>

      <div *ngIf="!isLoading && characters.length === 0" class="text-center py-8">
        <p class="text-terminal-text mb-4">NENHUM PERSONAGEM ENCONTRADO</p>
        <p class="text-terminal-text mb-6">Crie seu primeiro personagem para iniciar a aventura</p>
        <a routerLink="/characters/create" class="btn-terminal">[CRIAR PERSONAGEM]</a>
      </div>

      <div *ngIf="!isLoading && characters.length > 0" class="space-y-4">
        <div *ngFor="let character of characters; trackBy: trackByCharacterId" class="terminal-window border border-terminal-border p-4 hover:border-terminal-accent transition-colors">
          <div class="flex justify-between items-start">
            <div class="flex-1">
              <div class="flex items-center space-x-4 mb-3">
                <app-character-avatar
                  [characterName]="character.name"
                  [characterRace]="character.race"
                  [characterClass]="getCharacterClass(character)"
                  [size]="'medium'"
                  [usePixelArt]="true"
                  [showClassIcon]="true">
                </app-character-avatar>
                <div>
                  <h3 class="text-lg font-bold text-terminal-accent">{{ character.name.toUpperCase() }}</h3>
                  <p class="text-terminal-text text-sm">{{ (character.race || '').toUpperCase() }} {{ getCharacterClass(character).toUpperCase() }}</p>
                  <p *ngIf="character.description" class="text-terminal-text text-xs mt-1 opacity-75">{{ character.description }}</p>
                </div>
              </div>

              <div class="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div *ngIf="character.level">
                  <span class="text-terminal-accent">NÍVEL:</span>
                  <span class="text-terminal-text ml-2">{{ character.level }}</span>
                </div>
                <div *ngIf="character.experience">
                  <span class="text-terminal-accent">EXP:</span>
                  <span class="text-terminal-text ml-2">{{ character.experience }}</span>
                </div>
                <div *ngIf="character.stats">
                  <span class="text-terminal-accent">HP:</span>
                  <span class="text-terminal-text ml-2">{{ character.stats.health }}/{{ character.stats.max_health }}</span>
                </div>
                <div *ngIf="character.stats">
                  <span class="text-terminal-accent">MP:</span>
                  <span class="text-terminal-text ml-2">{{ character.stats.mana }}/{{ character.stats.max_mana }}</span>
                </div>
              </div>

              <div *ngIf="hasNewAttributes(character)" class="mt-3 grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
                <div><span class="text-terminal-accent">MUT:</span> <span class="text-terminal-text ml-1">{{ character.attributes['mutacao'] || 0 }}</span></div>
                <div><span class="text-terminal-accent">SAB:</span> <span class="text-terminal-text ml-1">{{ character.attributes['sabedoria'] || 0 }}</span></div>
                <div><span class="text-terminal-accent">RES:</span> <span class="text-terminal-text ml-1">{{ character.attributes['resistencia'] || 0 }}</span></div>
                <div><span class="text-terminal-accent">FUR:</span> <span class="text-terminal-text ml-1">{{ character.attributes['furia'] || 0 }}</span></div>
                <div><span class="text-terminal-accent">AGI:</span> <span class="text-terminal-text ml-1">{{ character.attributes['agilidade'] || 0 }}</span></div>
              </div>
            </div>

            <div class="flex flex-col space-y-2 ml-4">
              <a [routerLink]="['/characters', character.id, 'edit']" class="btn-terminal text-sm">[EDITAR]</a>
              <a [routerLink]="['/campaigns/start']" [queryParams]="{ characterId: character.id }" class="btn-terminal text-sm">[AVENTURA]</a>
              <button (click)="promptDelete(character)" class="btn-terminal text-sm text-terminal-error border-terminal-error hover:bg-terminal-error hover:text-terminal-bg">[DELETAR]</button>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-8 border-t border-terminal-border pt-4">
        <div class="text-terminal-text text-sm">
          <p class="prompt">PERSONAGENS CARREGADOS: {{ characters.length }}</p>
          <p>ESTADO DO BANCO: CONECTADO</p>
          <p>ÚLTIMA ATUALIZAÇÃO: {{ getCurrentTime() }}</p>
        </div>
      </div>
    </div>

    <!-- Confirm Delete Modal -->
    <app-confirm-dialog
      [visible]="confirmingCharacter !== null"
      [title]="'CONFIRMAR EXCLUSÃO'"
      [message]="'Tem certeza que deseja deletar ' + (confirmingCharacter?.name || '') + '? Esta ação não pode ser desfeita.'"
      [confirmLabel]="'DELETAR'"
      [cancelLabel]="'CANCELAR'"
      (confirmed)="confirmDelete()"
      (canceled)="cancelDelete()"
    ></app-confirm-dialog>
  `,
  styles: [`
    .text-terminal-error { color: #ff0000; }
    .border-terminal-error { border-color: #ff0000; }
  `]
})
export class CharacterListComponent implements OnInit {
  characters: Character[] = [];
  isLoading = false;
  errorMessage = '';
  confirmingCharacter: Character | null = null;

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
      },
      error: (error) => {
        this.errorMessage = error.message || 'Falha ao carregar personagens';
        this.isLoading = false;
      }
    });
  }

  promptDelete(character: Character): void {
    this.confirmingCharacter = character;
  }

  confirmDelete(): void {
    if (!this.confirmingCharacter) return;
    const id = this.confirmingCharacter.id;
    this.characterService.deleteCharacter(id).subscribe({
      next: () => {
        this.characters = this.characters.filter(c => c.id !== id);
        this.confirmingCharacter = null;
      },
      error: (error) => {
        this.errorMessage = error.message || 'Falha ao deletar personagem';
        this.confirmingCharacter = null;
      }
    });
  }

  cancelDelete(): void {
    this.confirmingCharacter = null;
  }

  trackByCharacterId(index: number, character: Character): string {
    return character.id;
  }

  getCurrentTime(): string { return new Date().toLocaleString(); }

  getCharacterClass(character: Character): string {
    if (character.character_class) {
      return typeof character.character_class === 'string' ? character.character_class : String(character.character_class);
    }
    if ((character as any).class) { return (character as any).class as string; }
    return 'desconhecida';
  }

  hasNewAttributes(character: Character): boolean {
    const a: any = character.attributes || {};
    return [a.mutacao, a.sabedoria, a.resistencia, a.furia, a.agilidade].some(v => v !== undefined);
  }
}
