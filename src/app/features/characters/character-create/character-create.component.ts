import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { CharacterService } from '../../../core/services/character.service';
import { CreateCharacterRequest, CharacterAttributes } from '../../../core/models/character.model';

@Component({
  selector: 'app-character-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  styleUrls: ['./character-create.component.scss'],
  template: `
    <div class="terminal-window p-6 fade-in">
      <h1 class="text-2xl font-bold text-terminal-accent mb-4">[CRIAR PERSONAGEM]</h1>

      <form [formGroup]="characterForm" (ngSubmit)="onSubmit()" class="form-terminal">
        <div class="form-group">
          <label class="form-label">NOME</label>
          <input class="input-terminal" type="text" formControlName="name" placeholder="Nome do personagem" />
        </div>

        <div class="form-group">
          <label class="form-label">RAÇA</label>
          <select class="input-terminal" formControlName="race">
            <option value="" disabled>Selecione...</option>
            <option *ngFor="let r of races" [value]="r">{{ r }}</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">CLASSE</label>
          <select class="input-terminal" formControlName="character_class">
            <option value="" disabled>Selecione...</option>
            <option *ngFor="let c of classes" [value]="c">{{ c }}</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">DESCRIÇÃO</label>
          <textarea class="input-terminal" rows="3" formControlName="description" placeholder="Breve descrição"></textarea>
        </div>

        <div class="form-group">
          <label class="form-label">ATRIBUTOS (até 10 pontos no total)</label>
          <div class="attribute-wrapper">
            <div *ngFor="let attr of attributeNames" class="attribute-card">
              <span class="attribute-name">{{ getAttributeLabel(attr) }}</span>
              <div class="attribute-controls">
                <button type="button" class="btn-terminal attribute-btn" (click)="decrease(attr)" [disabled]="getValue(attr) <= 0">[-]</button>
                <input class="input-terminal attribute-value" type="number" [value]="getValue(attr)" readonly />
                <button type="button" class="btn-terminal attribute-btn" (click)="increase(attr)" [disabled]="getValue(attr) >= 5 || usedPoints >= 10">[+]</button>
              </div>
            </div>
          </div>
          <div class="text-terminal-accent text-sm mt-2">Pontos usados: {{ usedPoints }} / 10</div>
          <div *ngIf="usedPoints > 10" class="text-terminal-error text-xs mt-1">Você excedeu o limite de pontos.</div>
        </div>

        <div class="flex gap-3 mt-4">
          <button class="btn-terminal" type="submit" [disabled]="characterForm.invalid || usedPoints > 10">[CRIAR]</button>
          <a class="btn-terminal" routerLink="/characters">[CANCELAR]</a>
        </div>
      </form>
    </div>
  `,
})
export class CharacterCreateComponent implements OnInit {
  characterForm: FormGroup;
  usedPoints = 0;
  attributeNames = ['mutacao', 'sabedoria', 'resistencia', 'furia', 'agilidade'];
  races = ['Luminari', 'Frigidos', 'Velarin', 'Mordren', 'Drakthar'];
  classes = ['Catalisador', 'Guardiao', 'Exilado', 'Berserker'];

  constructor(
    private fb: FormBuilder,
    private characterService: CharacterService,
    private router: Router
  ) {
    this.characterForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      race: ['', Validators.required],
      character_class: ['', Validators.required],
      description: [''],
      mutacao: [0, [Validators.required, Validators.min(0), Validators.max(5)]],
      sabedoria: [0, [Validators.required, Validators.min(0), Validators.max(5)]],
      resistencia: [0, [Validators.required, Validators.min(0), Validators.max(5)]],
      furia: [0, [Validators.required, Validators.min(0), Validators.max(5)]],
      agilidade: [0, [Validators.required, Validators.min(0), Validators.max(5)]],
    });
  }

  ngOnInit(): void {
    this.characterForm.valueChanges.subscribe(() => this.updateUsedPoints());
  }

  getAttributeLabel(attr: string): string {
    const labels: Record<string, string> = {
      mutacao: 'Mutação',
      sabedoria: 'Sabedoria',
      resistencia: 'Resistência',
      furia: 'Fúria',
      agilidade: 'Agilidade'
    };
    return labels[attr] || attr.replace(/_/g, ' ').toUpperCase();
  }
  getValue(attr: string): number {
    return Number(this.characterForm.get(attr)?.value || 0);
  }

  increase(attr: string): void {
    const current = this.getValue(attr);
    if (current >= 5) return;
    if (this.usedPoints >= 10) return;
    this.characterForm.get(attr)?.setValue(current + 1);
  }

  decrease(attr: string): void {
    const current = this.getValue(attr);
    if (current <= 0) return;
    this.characterForm.get(attr)?.setValue(current - 1);
  }

  updateUsedPoints(): void {
    const sum = this.attributeNames
      .map(a => Number(this.characterForm.get(a)?.value || 0))
      .reduce((acc, v) => acc + v, 0);
    this.usedPoints = sum;
  }

  onSubmit(): void {
    if (this.characterForm.invalid || this.usedPoints > 10) return;

    const attrsAscii = {
      mutacao: this.characterForm.value.mutacao,
      sabedoria: this.characterForm.value.sabedoria,
      resistencia: this.characterForm.value.resistencia,
      furia: this.characterForm.value.furia,
      agilidade: this.characterForm.value.agilidade,
    } as CharacterAttributes;

    const payload: CreateCharacterRequest = {
      name: this.characterForm.value.name,
      race: this.characterForm.value.race,
      character_class: this.characterForm.value.character_class,
      description: this.characterForm.value.description,
      attributes: attrsAscii,
    };

    this.characterService.createCharacter(payload).subscribe({
      next: () => this.router.navigate(['/characters']),
      error: () => this.router.navigate(['/characters']),
    });
  }
}










