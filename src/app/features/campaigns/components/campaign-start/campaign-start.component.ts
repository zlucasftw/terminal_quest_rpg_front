import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { finalize } from 'rxjs/operators';

import { Character } from '../../../../core/models/character.model';
import { CampaignService } from '../../services/campaign.service';
import { CharacterSelectorComponent } from '../../../../shared/components/character-selector/character-selector.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { ErrorDisplayComponent } from '../../../../shared/components/error-display/error-display.component';

interface CampaignTemplate {
  id: string;
  title: string;
  description: string;
  difficulty: 'easy' | 'medium' | 'hard' | 'nightmare';
  estimated_duration: string;
  requirements?: string[];
  custom?: boolean;
}

@Component({
  selector: 'app-campaign-start',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    CharacterSelectorComponent, 
    LoadingComponent, 
    ErrorDisplayComponent
  ],
  template: `
    <div class="terminal-container">
      <div class="terminal-header">
        <div class="header-content">
          <div>
            <h1 class="terminal-title">INICIALIZAÇÃO DE CAMPANHA</h1>
            <div class="terminal-subtitle">Prepare-se para a sua aventura</div>
          </div>
          <div class="header-actions">
            <button 
              (click)="goBack()"
              class="terminal-button secondary">
              ← Voltar para Campanhas
            </button>
          </div>
        </div>
      </div>

      <!-- Loading State -->
      <div *ngIf="loading" class="terminal-loading">
        <app-loading [message]="'Inicializando sistemas da campanha...'"></app-loading>
      </div>

      <!-- Error State -->
      <div *ngIf="error && !loading" class="terminal-error">
        <app-error-display 
          [error]="error"
          (dismissed)="clearError()">
        </app-error-display>
      </div>

      <!-- Campaign Setup -->
      <div *ngIf="!loading && !error" class="setup-content">
        
        <!-- Step 1: Campaign Selection -->
  <div class="terminal-section" [class.active]="currentStep === 1" [class.completed]="currentStep > 1">
          <div class="step-header">
            <h2 class="step-title">
              <span class="step-number">[ETAPA 1]</span>
              SELEÇÃO DE CAMPANHA
            </h2>
            <div *ngIf="currentStep > 1" class="step-status completed">✓ CONCLUÍDO</div>
          </div>

          <div *ngIf="currentStep === 1" class="step-content">
            <div class="campaign-templates">
              <div 
                *ngFor="let template of campaignTemplates; trackBy: trackByTemplateId"
                class="template-card"
                [class.selected]="selectedTemplate?.id === template.id"
                [class.custom]="template.custom"
                (click)="selectTemplate(template)">
                
                <div class="template-header">
                  <h3 class="template-title">{{ template.title }}</h3>
                  <span class="difficulty-badge" [class]="template.difficulty">
                    {{ difficultyLabel(template.difficulty) }}
                  </span>
                </div>

                <div class="template-description">
                  {{ template.description }}
                </div>

                <div class="template-info">
                  <div class="info-item">
                    <span class="info-label">DURAÇÃO ESTIMADA:</span>
                    <span class="info-value">{{ template.estimated_duration }}</span>
                  </div>
                  
                  <div *ngIf="template.requirements" class="info-item">
                    <span class="info-label">REQUISITOS:</span>
                    <span class="info-value">{{ template.requirements.join(', ') }}</span>
                  </div>
                </div>

                <div *ngIf="selectedTemplate?.id === template.id" class="selection-indicator">
                  <ng-container *ngIf="template.custom; else selectedLabel">▶ CAMPANHA PERSONALIZADA ◀</ng-container>
                  <ng-template #selectedLabel>▶ CAMPANHA SELECIONADA ◀</ng-template>
                </div>
              </div>
            </div>

            <div *ngIf="selectedTemplate?.custom" class="custom-campaign-form">
              <label class="terminal-label" for="customCampaignName">
                Nome da campanha personalizada
              </label>
              <input 
                id="customCampaignName"
                type="text"
                [(ngModel)]="customCampaignName"
                class="terminal-input"
                placeholder="Ex.: Crônicas da Fortaleza de Ferro" />
              <div class="input-hint">
                Esse nome aparecerá para os jogadores e poderá ser editado depois.
              </div>
            </div>

            <div class="step-actions">
              <button 
                (click)="nextStep()"
                [disabled]="isTemplateSelectionDisabled()"
                class="terminal-button primary">
                Continuar para Seleção de Personagem
              </button>
            </div>
          </div>

          <div *ngIf="currentStep > 1" class="step-summary">
            <div class="summary-item">
              <span class="summary-label">Campanha Selecionada:</span>
              <span class="summary-value">{{ getSelectedCampaignLabel() }}</span>
            </div>
          </div>
        </div>

        <!-- Step 2: Character Selection -->
        <div class="terminal-section" [class.active]="currentStep === 2" [class.completed]="currentStep > 2">
          <div class="step-header">
            <h2 class="step-title">
              <span class="step-number">[ETAPA 2]</span>
              SELEÇÃO DE PERSONAGEM
            </h2>
            <div *ngIf="currentStep > 2" class="step-status completed">✓ CONCLUÍDO</div>
            <div *ngIf="currentStep < 2" class="step-status pending">PENDENTE</div>
          </div>

          <div *ngIf="currentStep === 2" class="step-content">
            <app-character-selector
              (characterSelected)="onCharacterSelected($event)"
              (selectionConfirmed)="onCharacterConfirmed($event)">
            </app-character-selector>

            <div class="step-actions">
              <button 
                (click)="previousStep()"
                class="terminal-button secondary">
                ← Etapa Anterior
              </button>
              <button 
                (click)="nextStep()"
                [disabled]="!selectedCharacter"
                class="terminal-button primary">
                Continuar para Configuração
              </button>
            </div>
          </div>

          <div *ngIf="currentStep > 2" class="step-summary">
            <div class="summary-item">
              <span class="summary-label">Personagem Selecionado:</span>
              <span class="summary-value">{{ selectedCharacter?.name }} ({{ selectedCharacter?.character_class }})</span>
            </div>
          </div>
        </div>

        <!-- Step 3: Campaign Configuration -->
        <div class="terminal-section" [class.active]="currentStep === 3">
          <div class="step-header">
            <h2 class="step-title">
              <span class="step-number">[ETAPA 3]</span>
              CONFIGURAÇÃO DA CAMPANHA
            </h2>
            <div *ngIf="currentStep < 3" class="step-status pending">PENDENTE</div>
          </div>

          <div *ngIf="currentStep === 3" class="step-content">
            <div class="config-section">
              <h3 class="config-title">Configurações da Campanha</h3>
              
              <div class="config-options">
                <div class="config-option">
                  <label class="terminal-label">
                    <input 
                      type="checkbox" 
                      [(ngModel)]="campaignConfig.narration_style_detailed"
                      class="terminal-checkbox">
                    Narração Detalhada
                  </label>
                  <div class="option-description">
                    Habilita descrições ricas e detalhadas de eventos e ambientes
                  </div>
                </div>

                <div class="config-option">
                  <label class="terminal-label">
                    <input 
                      type="checkbox" 
                      [(ngModel)]="campaignConfig.auto_save"
                      class="terminal-checkbox">
                    Salvar progresso automaticamente
                  </label>
                  <div class="option-description">
                    Salva automaticamente o progresso da campanha a cada poucas ações
                  </div>
                </div>

                <div class="config-option">
                  <label class="terminal-label">
                    <input 
                      type="checkbox" 
                      [(ngModel)]="campaignConfig.permadeath"
                      class="terminal-checkbox">
                    Modo Morte Permanente
                  </label>
                  <div class="option-description">
                    A morte do personagem resulta no fracasso permanente da campanha
                  </div>
                </div>
              </div>
            </div>

            <div class="final-review">
              <h3 class="review-title">Resumo da Campanha</h3>
              <div class="review-content">
                <div class="review-item">
                  <span class="review-label">Campanha:</span>
                  <span class="review-value">{{ getSelectedCampaignLabel() }}</span>
                </div>
                <div class="review-item">
                  <span class="review-label">Personagem:</span>
                  <span class="review-value">{{ selectedCharacter?.name }} ({{ selectedCharacter?.character_class }})</span>
                </div>
                <div class="review-item">
                  <span class="review-label">Dificuldade:</span>
                  <span class="review-value">{{ selectedTemplate?.difficulty?.toUpperCase() }}</span>
                </div>
              </div>
            </div>

            <div class="step-actions">
              <button 
                (click)="previousStep()"
                class="terminal-button secondary">
                ← Etapa Anterior
              </button>
              <button 
                (click)="startCampaign()"
                [disabled]="isStartingCampaign"
                class="terminal-button primary large">
                {{ isStartingCampaign ? 'INICIALIZANDO...' : 'INICIAR CAMPANHA' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./campaign-start.component.scss']
})
export class CampaignStartComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private preselectedTemplateId: string | null = null;

  currentStep = 1;
  loading = false;
  error: string | null = null;
  isStartingCampaign = false;

  campaignTemplates: CampaignTemplate[] = [];
  selectedTemplate: CampaignTemplate | null = null;
  selectedCharacter: Character | null = null;
  customCampaignName = '';
  
  campaignConfig = {
    narration_style_detailed: true,
    auto_save: true,
    permadeath: false
  };

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private campaignService: CampaignService
  ) {}

  ngOnInit(): void {
    this.loadCampaignTemplates();
    
    // Check for preselected template from query params
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe(params => {
      this.preselectedTemplateId = params['campaignTemplate'] || null;
      if (this.preselectedTemplateId) {
        this.applyPreselectedTemplate();
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadCampaignTemplates(): void {
    this.loading = true;
    
    // TODO: Replace with service call when API is available
    this.campaignTemplates = [
      {
        id: 'custom',
        title: 'Campanha Personalizada',
        description: 'Monte uma campanha do zero, definindo objetivos, encontros e recompensas de acordo com o seu grupo.',
        difficulty: 'medium',
        estimated_duration: 'Você decide',
        custom: true,
        requirements: ['Defina sua própria agenda', 'Configure objetivos e desafios']
      },
      {
        id: '1',
        title: 'As Catacumbas Esquecidas',
        description: 'Explore antigas ruínas subterrâneas repletas de mistérios e perigos. Desvende os segredos de uma civilização perdida enquanto enfrenta criaturas profanas.',
        difficulty: 'medium',
        estimated_duration: '2–3 horas',
        requirements: ['Nível 5+', 'Habilidades básicas de combate']
      },
      {
        id: '2',
        title: 'Expedição à Toca do Dragão',
        description: 'Enfrente o dragão lendário que aterroriza as terras do norte. Apenas os heróis mais corajosos ousam entrar em seu domínio.',
        difficulty: 'hard',
        estimated_duration: '4–6 horas',
        requirements: ['Nível 10+', 'Resistência a fogo', 'Combate avançado']
      },
      {
        id: '3',
        title: 'A Missão do Mercador',
        description: 'Ajude um mercador a recuperar mercadorias roubadas por bandidos. Uma aventura perfeita para heróis iniciantes aprenderem o básico.',
        difficulty: 'easy',
        estimated_duration: '1–2 horas'
      },
      {
        id: '4',
        title: 'A Mansão Amaldiçoada',
        description: 'Investigue uma mansão assombrada onde aventureiros anteriores desapareceram misteriosamente. Atividade paranormal garantida.',
        difficulty: 'nightmare',
        estimated_duration: '6–8 horas',
        requirements: ['Nível 15+', 'Fortaleza mental', 'Bênção sagrada']
      }
    ];

    this.loading = false;
    this.applyPreselectedTemplate();
  }

  private applyPreselectedTemplate(): void {
    if (!this.preselectedTemplateId || this.campaignTemplates.length === 0) {
      return;
    }

    const template = this.campaignTemplates.find(t => t.id === this.preselectedTemplateId);
    if (template) {
      this.selectTemplate(template);
    }
  }

  selectTemplate(template: CampaignTemplate): void {
    this.selectedTemplate = template;
    if (template.custom) {
      this.customCampaignName = '';
    } else {
      this.customCampaignName = template.title;
    }
  }

  onCharacterSelected(character: Character | null): void {
    this.selectedCharacter = character;
  }

  onCharacterConfirmed(character: Character): void {
    this.selectedCharacter = character;
    this.nextStep();
  }

  nextStep(): void {
    if (this.currentStep < 3) {
      this.currentStep++;
    }
  }

  previousStep(): void {
    if (this.currentStep > 1) {
      this.currentStep--;
    }
  }

  startCampaign(): void {
    if (!this.selectedTemplate || !this.selectedCharacter) {
      this.error = 'Conclua todas as etapas antes de iniciar a campanha.';
      return;
    }

    if (this.selectedTemplate.custom && !this.customCampaignName.trim()) {
      this.error = 'Defina um nome para sua campanha personalizada antes de continuar.';
      return;
    }

    this.isStartingCampaign = true;
    this.error = null;

    const characterId = this.selectedCharacter.id;
    if (!characterId) {
      this.error = 'O personagem selecionado está sem identificador. Escolha outro personagem.';
      this.isStartingCampaign = false;
      return;
    }

    const campaignTitle = this.selectedTemplate.custom
      ? this.customCampaignName.trim()
      : this.selectedTemplate.title;

    this.campaignService.startCampaign({
      character_id: characterId,
      campaign_title: campaignTitle
    }).pipe(
      takeUntil(this.destroy$),
      finalize(() => this.isStartingCampaign = false)
    ).subscribe({
      next: (campaignState) => {
        if (!campaignState?.campaign_id) {
          this.error = 'A API não retornou o ID da campanha. Não foi possível iniciar o jogo.';
          return;
        }
        this.router.navigate(['/campaigns', campaignState.campaign_id, 'play']);
      },
      error: (error) => {
        this.error = error?.message || 'Falha ao iniciar a campanha. Tente novamente.';
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/campaigns']);
  }

  clearError(): void {
    this.error = null;
  }

  trackByTemplateId(index: number, template: CampaignTemplate): string {
    return template.id;
  }

  isTemplateSelectionDisabled(): boolean {
    if (!this.selectedTemplate) {
      return true;
    }

    if (this.selectedTemplate.custom) {
      return !this.customCampaignName.trim();
    }

    return false;
  }

  getSelectedCampaignLabel(): string {
    if (!this.selectedTemplate) {
      return '';
    }

    if (this.selectedTemplate.custom) {
      return this.customCampaignName.trim() || this.selectedTemplate.title;
    }

    return this.selectedTemplate.title;
  }

  difficultyLabel(d: CampaignTemplate['difficulty']): string {
    switch (d) {
      case 'easy': return 'FÁCIL';
      case 'medium': return 'MÉDIO';
      case 'hard': return 'DIFÍCIL';
      case 'nightmare': return 'PESADELO';
      default: return String(d).toUpperCase();
    }
  }
}
