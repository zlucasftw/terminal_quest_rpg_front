import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { CharacterService } from '../../../core/services/character.service';
import { Character, CharacterAttributes } from '../../../core/models/character.model';

type AttributeKey = 'mutacao' | 'sabedoria' | 'resistencia' | 'furia' | 'agilidade';

@Component({
  selector: 'app-character-edit',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, ConfirmDialogComponent],
  template: `
    <div class="terminal-window p-6 fade-in">
      <div class="mb-6">
        <h1 class="text-2xl font-bold text-terminal-accent mb-2">
          <span class="prompt">PROTOCOLO DE MODIFICAÇÃO DE PERSONAGEM</span>
        </h1>
        <p class="text-terminal-text">
          Atualize os dados do personagem no sistema
        </p>
      </div>

      <div *ngIf="isLoading" class="text-center py-8">
        <p class="text-terminal-text">
          <span class="cursor">CARREGANDO DADOS DO PERSONAGEM...</span>
        </p>
      </div>

      <div *ngIf="!isLoading && character" class="space-y-6">
        <form [formGroup]="editForm" (ngSubmit)="onSubmit()" class="form-terminal">
          <div class="form-group">
            <label class="form-label">
              <span class="prompt">NOME DO PERSONAGEM:</span>
            </label>
            <input
              type="text"
              formControlName="name"
              class="input-terminal w-full"
              [class.border-terminal-error]="editForm.get('name')?.invalid && editForm.get('name')?.touched">
            <div *ngIf="editForm.get('name')?.invalid && editForm.get('name')?.touched"
                 class="text-terminal-error text-sm mt-1">
              <span *ngIf="editForm.get('name')?.errors?.['required']">Nome do personagem é obrigatório</span>
              <span *ngIf="editForm.get('name')?.errors?.['minlength']">O nome deve ter, no mínimo, 3 caracteres</span>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">
              <span class="prompt">INFORMAÇÕES DO PERSONAGEM:</span>
            </label>
            <div class="terminal-window border border-terminal-border p-4 space-y-4">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4 info-grid">
                <div>
                  <span class="text-terminal-accent block mb-2">RAÇA:</span>
                  <select
                    class="input-terminal w-full"
                    formControlName="race"
                    [class.border-terminal-error]="editForm.get('race')?.invalid && editForm.get('race')?.touched">
                    <option value="" disabled>Selecione...</option>
                    <option *ngFor="let race of races" [value]="race">{{ race }}</option>
                  </select>
                </div>
                <div>
                  <span class="text-terminal-accent block mb-2">CLASSE:</span>
                  <select
                    class="input-terminal w-full"
                    formControlName="character_class"
                    [class.border-terminal-error]="editForm.get('character_class')?.invalid && editForm.get('character_class')?.touched">
                    <option value="" disabled>Selecione...</option>
                    <option *ngFor="let classe of classes" [value]="classe">{{ classe }}</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">
              <span class="prompt">ATRIBUTOS PRINCIPAIS:</span>
            </label>
            <div class="terminal-window border border-terminal-border p-4">
              <div class="attribute-grid grid grid-cols-2 md:grid-cols-5 gap-4">
                <div *ngFor="let attr of attributeNames" class="attribute-item">
                  <span class="attribute-label">{{ attributeLabels[attr] }}</span>
                  <div class="attribute-controls">
                    <button type="button"
                            class="btn-terminal attribute-btn"
                            (click)="decrease(attr)"
                            [disabled]="getAttributeValue(attr) <= 0 || isUpdating">
                      [-]
                    </button>
                    <input class="input-terminal attribute-value" type="number" [value]="getAttributeValue(attr)" readonly>
                    <button type="button"
                            class="btn-terminal attribute-btn"
                            (click)="increase(attr)"
                            [disabled]="getAttributeValue(attr) >= maxPointsPerAttribute || usedPoints >= maxAttributePoints || isUpdating">
                      [+]
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div class="points-summary text-terminal-accent text-sm">PONTOS USADOS: {{ usedPoints }} / {{ maxAttributePoints }}</div>
          </div>

          <div *ngIf="errorMessage" class="text-terminal-error text-sm mb-4">
            ERRO: {{ errorMessage }}
          </div>

          <div class="flex space-x-4">
            <button
              type="submit"
              [disabled]="editForm.invalid || isUpdating"
              class="btn-terminal flex-1">
              <span *ngIf="!isUpdating">[ATUALIZAR PERSONAGEM]</span>
              <span *ngIf="isUpdating">[ATUALIZANDO...]</span>
            </button>

          </div>
        </form>

        <div class="border-t border-terminal-border pt-6">
          <h3 class="text-terminal-accent font-bold mb-4">AÇÕES DO PERSONAGEM:</h3>
          <div class="flex flex-wrap gap-4">
            <a [routerLink]="['/campaigns/start']"
               [queryParams]="{ characterId: character.id }"
               class="btn-terminal">
              [INICIAR AVENTURA]
            </a>
            <button
              type="button"
              class="btn-terminal text-terminal-error border-terminal-error hover:bg-terminal-error hover:text-terminal-bg"
              (click)="deleteCharacter()"
              [disabled]="isUpdating">
              [EXCLUIR PERSONAGEM]
            </button>
          </div>
        </div>

        <div class="border-t border-terminal-border pt-4">
          <div class="text-terminal-text text-sm">
            <p>CRIADO EM: {{ character.created_at | date:'medium' }}</p>
            <p>ÚLTIMA MODIFICAÇÃO: {{ character.updated_at | date:'medium' }}</p>
            <p>ID DO PERSONAGEM: {{ character.id }}</p>
          </div>
        </div>
      </div>
    </div>

    <app-confirm-dialog
      [visible]="confirmDeleteVisible"
      [title]="'CONFIRMAR EXCLUSÃO'"
      [message]="'Você tem certeza que deseja excluir ' + (character?.name || '') + '? Esta ação não pode ser desfeita.'"
      [confirmLabel]="'EXCLUIR'"
      [cancelLabel]="'CANCELAR'"
      (confirmed)="confirmDeleteCharacter()"
      (canceled)="confirmDeleteVisible = false">
    </app-confirm-dialog>
  `,
  styles: [`
    .text-terminal-error {
      color: #ff0000;
    }
    .border-terminal-error {
      border-color: #ff0000;
    }

    :host .info-grid > div {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    :host .info-grid .input-terminal {
      width: 100%;
    }

    :host select.input-terminal {
      background-color: rgba(18, 18, 18, 0.95);
      color: inherit;
      border-color: #404040;
      transition: background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
      appearance: none;
      -webkit-appearance: none;
      -moz-appearance: none;
      padding-right: 1.25rem;
      background-image:
        linear-gradient(45deg, transparent 50%, #ffb000 50%),
        linear-gradient(135deg, #ffb000 50%, transparent 50%),
        linear-gradient(to right, #404040, #404040);
      background-position:
        calc(100% - 0.65rem) 52%,
        calc(100% - 0.38rem) 52%,
        calc(100% - 1.05rem) 50%;
      background-size: 0.22rem 0.22rem, 0.22rem 0.22rem, 1px 55%;
      background-repeat: no-repeat;
    }

    :host select.input-terminal:hover,
    :host select.input-terminal:focus {
      background-color: rgba(12, 12, 12, 0.98);
      border-color: #ffb000;
      box-shadow: 0 0 0 1px rgba(255, 176, 0, 0.25);
    }

    :host select.input-terminal option,
    :host select.input-terminal optgroup {
      background-color: #111;
      color: #ffdf8a;
    }

    :host select.input-terminal option:hover,
    :host select.input-terminal option:checked {
      background-color: #1f1f1f;
      color: #ffb000;
    }

    :host select.input-terminal::-ms-expand {
      display: none;
    }

    :host .attribute-grid {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.75rem 1.25rem;
    }

    :host .attribute-item {
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      align-items: center;
      text-align: center;
      flex: 1 1 calc(50% - 1.25rem);
      max-width: 200px;
    }

    @media (max-width: 480px) {
      :host .attribute-item {
        flex: 1 1 100%;
        max-width: none;
      }
    }

    @media (min-width: 768px) {
      :host .attribute-item {
        flex: 1 1 calc(33.333% - 1.25rem);
      }
    }

    @media (min-width: 1024px) {
      :host .attribute-item {
        flex: 0 1 calc(20% - 1.25rem);
        max-width: none;
      }
    }

    :host .attribute-label {
      font-size: 0.85rem;
      letter-spacing: 0.06em;
      color: #ffb000;
      text-transform: uppercase;
    }

    :host .attribute-controls {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      padding: 0.25rem 0.4rem;
      border: 1px solid rgba(255, 176, 0, 0.35);
      background: rgba(0, 0, 0, 0.25);
      width: 100%;
      margin: 0 auto;
    }

    :host .attribute-btn {
      min-width: 2.35rem;
      padding: 0.28rem 0;
      line-height: 1;
      font-size: 0.95rem;
    }

    :host .attribute-btn:disabled {
      opacity: 0.6;
    }

    :host .attribute-value {
      width: 2.8rem;
      text-align: center;
      padding: 0.28rem 0.35rem;
      font-size: 0.95rem;
    }

    :host .points-summary {
      font-size: 0.85rem;
      letter-spacing: 0.05em;
    }
  `]
})
export class CharacterEditComponent implements OnInit {
  character: Character | null = null;
  editForm: FormGroup;
  isLoading = false;
  isUpdating = false;
  errorMessage = '';
  characterId = '';
  confirmDeleteVisible = false;

  usedPoints = 0;
  readonly maxAttributePoints = 10;
  readonly maxPointsPerAttribute = 5;

  readonly attributeNames: AttributeKey[] = ['mutacao', 'sabedoria', 'resistencia', 'furia', 'agilidade'];
  readonly attributeLabels: Record<AttributeKey, string> = {
    mutacao: 'Mutação',
    sabedoria: 'Sabedoria',
    resistencia: 'Resistência',
    furia: 'Fúria',
    agilidade: 'Agilidade'
  };

  races: string[] = ['Luminari', 'Frigidos', 'Velarin', 'Mordren', 'Drakthar'];
  classes: string[] = ['Catalisador', 'Guardiao', 'Exilado', 'Berserker'];

  constructor(
    private formBuilder: FormBuilder,
    private characterService: CharacterService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.editForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      race: ['', Validators.required],
      character_class: ['', Validators.required],
      mutacao: [0, [Validators.required, Validators.min(0), Validators.max(this.maxPointsPerAttribute)]],
      sabedoria: [0, [Validators.required, Validators.min(0), Validators.max(this.maxPointsPerAttribute)]],
      resistencia: [0, [Validators.required, Validators.min(0), Validators.max(this.maxPointsPerAttribute)]],
      furia: [0, [Validators.required, Validators.min(0), Validators.max(this.maxPointsPerAttribute)]],
      agilidade: [0, [Validators.required, Validators.min(0), Validators.max(this.maxPointsPerAttribute)]]
    });

    this.editForm.valueChanges.subscribe(() => this.updateUsedPoints());
  }

  ngOnInit(): void {
    this.characterId = this.route.snapshot.params['id'];
    this.loadCharacter();
  }

  loadCharacter(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.characterService.getCharacter(this.characterId).subscribe({
      next: (character) => {
        this.character = character;
        this.editForm.patchValue({
          name: character.name,
          race: character.race || '',
          character_class: character.character_class || '',
          mutacao: character.attributes?.mutacao ?? 0,
          sabedoria: character.attributes?.sabedoria ?? 0,
          resistencia: character.attributes?.resistencia ?? 0,
          furia: character.attributes?.furia ?? 0,
          agilidade: character.attributes?.agilidade ?? 0
        });
        this.updateUsedPoints();
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = error.message || 'Falha para carregar o personagem. Tente novamente.';
        this.isLoading = false;
      }
    });
  }

  increase(attr: AttributeKey): void {
    const control = this.editForm.get(attr);
    if (!control) {
      return;
    }
    const current = Number(control.value || 0);
    if (current >= this.maxPointsPerAttribute) {
      return;
    }
    if (this.usedPoints >= this.maxAttributePoints) {
      return;
    }
    control.setValue(current + 1);
  }

  decrease(attr: AttributeKey): void {
    const control = this.editForm.get(attr);
    if (!control) {
      return;
    }
    const current = Number(control.value || 0);
    if (current <= 0) {
      return;
    }
    control.setValue(current - 1);
  }

  getAttributeValue(attr: AttributeKey): number {
    return Number(this.editForm.get(attr)?.value || 0);
  }

  updateUsedPoints(): void {
    this.usedPoints = this.attributeNames
      .map(attr => this.getAttributeValue(attr))
      .reduce((total, val) => total + val, 0);
  }

  onSubmit(): void {
    if (this.editForm.invalid || !this.character) {
      this.markFormGroupTouched();
      return;
    }

    this.isUpdating = true;
    this.errorMessage = '';

    const attributes: CharacterAttributes = this.attributeNames.reduce((acc, attr) => {
      (acc as any)[attr] = this.getAttributeValue(attr);
      return acc;
    }, {} as CharacterAttributes);

    const updateData: Partial<Character> = {
      name: this.editForm.value.name,
      race: this.editForm.value.race,
      character_class: this.editForm.value.character_class,
      class: this.editForm.value.character_class,
      level: this.character?.level ?? 1,
      description: this.character?.description,
      attributes
    };

    if (!this.character.id) {
      return;
    }

    this.characterService.updateCharacter(this.character.id, updateData).subscribe({
      next: (updatedCharacter) => {
        this.character = updatedCharacter;
        this.isUpdating = false;
        this.router.navigate(['/characters']);
      },
      error: (error) => {
        this.errorMessage = error.message || 'Falha para atualizar o personagem. Tente novamente.';
        this.isUpdating = false;
      }
    });
  }

  deleteCharacter(): void {
    if (!this.character || !this.character.id) {
      return;
    }
    this.confirmDeleteVisible = true;
  }

  confirmDeleteCharacter(): void {
    if (!this.character || !this.character.id) {
      this.confirmDeleteVisible = false;
      return;
    }
    this.characterService.deleteCharacter(this.character.id).subscribe({
      next: () => {
        this.confirmDeleteVisible = false;
        this.router.navigate(['/characters']);
      },
      error: (error) => {
        this.errorMessage = error.message || 'Falha para excluir o personagem. Tente novamente';
        this.confirmDeleteVisible = false;
      }
    });
  }

  private markFormGroupTouched(): void {
    Object.keys(this.editForm.controls).forEach(key => {
      const control = this.editForm.get(key);
      control?.markAsTouched();
    });
  }
}

