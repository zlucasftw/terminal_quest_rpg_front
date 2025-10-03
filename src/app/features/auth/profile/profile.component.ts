import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ApiService } from '../../../core/services/api.service';
import { User } from '../../../core/models/user.model';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="terminal-window p-6 fade-in">
      <div class="mb-6">
        <h1 class="text-2xl font-bold text-terminal-accent mb-2">
          <span class="cursor">PERFIL DO USUÁRIO</span>
        </h1>
        <p class="text-terminal-text">
          Gerencie as configurações e preferências da sua conta
        </p>
      </div>

      <div *ngIf="currentUser$ | async as user" class="space-y-8">
        <!-- User Information Display -->
        <div class="terminal-window border border-terminal-border p-6">
          <h2 class="text-lg font-bold text-terminal-accent mb-4">
            [INFORMAÇÕES DA CONTA]
          </h2>
          
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-terminal-text">
            <div>
              <span class="prompt">NOME:</span>
              <span class="ml-2">{{ user.name }}</span>
            </div>
            <div>
              <span class="prompt">E-MAIL:</span>
              <span class="ml-2">{{ user.email }}</span>
            </div>
            <div>
              <span class="prompt">MEMBRO DESDE:</span>
              <span class="ml-2">{{ user.created_at | date:'mediumDate' }}</span>
            </div>
          </div>
        </div>

        <!-- User Preferences -->
        <div class="terminal-window border border-terminal-border p-6">
          <h2 class="text-lg font-bold text-terminal-accent mb-4">
            [PREFERÊNCIAS DO USUÁRIO]
          </h2>
          
          <form [formGroup]="preferencesForm" (ngSubmit)="updatePreferences()" class="form-terminal">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="form-group">
                <label class="form-label">
                  <span class="prompt">TEMA:</span>
                </label>
                <select formControlName="theme" class="input-terminal w-full">
                  <option value="classic">Terminal Clássico</option>
                  <option value="amber">Âmbar Monocromático</option>
                  <option value="green">Fósforo Verde</option>
                  <option value="blue">Tela Azul</option>
                </select>
              </div>

              <div class="form-group">
                <label class="flex items-center space-x-2">
                  <input 
                    type="checkbox" 
                    formControlName="autoSave"
                    class="w-4 h-4 text-terminal-accent bg-transparent border-terminal-text rounded focus:ring-terminal-accent">
                  <span class="prompt">SALVAR CAMPANHAS AUTOMATICAMENTE</span>
                </label>
              </div>
            </div>

            <div class="flex space-x-4 mt-6">
              <button 
                type="submit" 
                [disabled]="preferencesForm.invalid || isUpdatingPreferences"
                class="btn-terminal">
                <span *ngIf="!isUpdatingPreferences">[ATUALIZAR PREFERÊNCIAS]</span>
                <span *ngIf="isUpdatingPreferences">[ATUALIZANDO...]</span>
              </button>
            </div>

            <div *ngIf="preferencesMessage" 
                 class="text-terminal-success text-sm mt-2">
              {{ preferencesMessage }}
            </div>
          </form>
        </div>

        <!-- Password Change -->
        <div class="terminal-window border border-terminal-border p-6">
          <h2 class="text-lg font-bold text-terminal-accent mb-4">
            [ALTERAR SENHA]
          </h2>
          
          <form [formGroup]="passwordForm" (ngSubmit)="changePassword()" class="form-terminal">
            <div class="space-y-4">
              <div class="form-group">
                <label class="form-label">
                  <span class="prompt">SENHA ATUAL:</span>
                </label>
                <input 
                  type="password" 
                  formControlName="currentPassword"
                  class="input-terminal w-full"
                  placeholder="Digite a senha atual"
                  [class.border-terminal-error]="passwordForm.get('currentPassword')?.invalid && passwordForm.get('currentPassword')?.touched">
                <div *ngIf="passwordForm.get('currentPassword')?.invalid && passwordForm.get('currentPassword')?.touched" 
                     class="text-terminal-error text-sm mt-1">
                  <span *ngIf="passwordForm.get('currentPassword')?.errors?.['required']">Senha atual é obrigatória</span>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">
                  <span class="prompt">NOVA SENHA:</span>
                </label>
                <input 
                  type="password" 
                  formControlName="newPassword"
                  class="input-terminal w-full"
                  placeholder="Digite a nova senha"
                  [class.border-terminal-error]="passwordForm.get('newPassword')?.invalid && passwordForm.get('newPassword')?.touched">
                <div *ngIf="passwordForm.get('newPassword')?.invalid && passwordForm.get('newPassword')?.touched" 
                     class="text-terminal-error text-sm mt-1">
                  <span *ngIf="passwordForm.get('newPassword')?.errors?.['required']">Nova senha é obrigatória</span>
                  <span *ngIf="passwordForm.get('newPassword')?.errors?.['minlength']">A senha deve ter pelo menos 6 caracteres</span>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">
                  <span class="prompt">CONFIRMAR NOVA SENHA:</span>
                </label>
                <input 
                  type="password" 
                  formControlName="confirmNewPassword"
                  class="input-terminal w-full"
                  placeholder="Confirme a nova senha"
                  [class.border-terminal-error]="passwordForm.get('confirmNewPassword')?.invalid && passwordForm.get('confirmNewPassword')?.touched">
                <div *ngIf="passwordForm.get('confirmNewPassword')?.invalid && passwordForm.get('confirmNewPassword')?.touched" 
                     class="text-terminal-error text-sm mt-1">
                  <span *ngIf="passwordForm.get('confirmNewPassword')?.errors?.['required']">Por favor, confirme a nova senha</span>
                </div>
                <div *ngIf="passwordForm.errors?.['passwordMismatch'] && passwordForm.get('confirmNewPassword')?.touched" 
                     class="text-terminal-error text-sm mt-1">
                  As senhas não coincidem
                </div>
              </div>
            </div>

            <div *ngIf="passwordErrorMessage" class="text-terminal-error text-sm mb-4">
              ERRO: {{ passwordErrorMessage }}
            </div>

            <div *ngIf="passwordSuccessMessage" class="text-terminal-success text-sm mb-4">
              {{ passwordSuccessMessage }}
            </div>

            <div class="flex space-x-4 mt-6">
              <button 
                type="submit" 
                [disabled]="passwordForm.invalid || isChangingPassword"
                class="btn-terminal">
                <span *ngIf="!isChangingPassword">[ALTERAR SENHA]</span>
                <span *ngIf="isChangingPassword">[ATUALIZANDO...]</span>
              </button>
              <button 
                type="button" 
                (click)="resetPasswordForm()"
                class="btn-terminal">
                [LIMPAR FORMULÁRIO]
              </button>
            </div>
          </form>
        </div>

        <!-- Account Actions -->
        <div class="terminal-window border border-terminal-border p-6">
          <h2 class="text-lg font-bold text-terminal-accent mb-4">
            [AÇÕES DA CONTA]
          </h2>
          
          <div class="space-y-4">
            <button 
              (click)="refreshSession()"
              [disabled]="isRefreshing"
              class="btn-terminal">
              <span *ngIf="!isRefreshing">[ATUALIZAR SESSÃO]</span>
              <span *ngIf="isRefreshing">[ATUALIZANDO...]</span>
            </button>
            
            <button 
              (click)="logout()"
              class="btn-terminal text-terminal-error border-terminal-error hover:bg-terminal-error hover:text-terminal-bg">
              [SAIR]
            </button>
          </div>
        </div>
      </div>

      <!-- Terminal decoration -->
      <div class="mt-8 border-t border-terminal-border pt-4">
        <div class="text-terminal-text text-xs">
          <p class="prompt">STATUS DO SISTEMA: GERENCIAMENTO DE PERFIL ATIVO</p>
          <p>NÍVEL DE SEGURANÇA: AUTENTICADO</p>
          <p>SESSÃO: VÁLIDA</p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .border-terminal-error {
      border-color: #ff6b6b !important;
    }
    .text-terminal-error {
      color: #ff6b6b;
    }
    .text-terminal-success {
      color: #00d4aa;
    }
  `]
})
export class ProfileComponent implements OnInit {
  currentUser$: Observable<User | null>;
  preferencesForm: FormGroup;
  passwordForm: FormGroup;
  
  isUpdatingPreferences = false;
  isChangingPassword = false;
  isRefreshing = false;
  
  preferencesMessage = '';
  passwordErrorMessage = '';
  passwordSuccessMessage = '';

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private apiService: ApiService,
    private router: Router
  ) {
    this.currentUser$ = this.authService.currentUser$;
    
    this.preferencesForm = this.formBuilder.group({
      theme: ['classic'],
      autoSave: [true]
    });

    this.passwordForm = this.formBuilder.group({
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmNewPassword: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });
  }

  ngOnInit(): void {
    // Initialize with default preferences
    this.preferencesForm.patchValue({
      theme: 'classic',
      autoSave: true
    });
  }

  passwordMatchValidator(form: FormGroup) {
    const newPassword = form.get('newPassword');
    const confirmNewPassword = form.get('confirmNewPassword');
    
    if (newPassword && confirmNewPassword && newPassword.value !== confirmNewPassword.value) {
      return { passwordMismatch: true };
    }
    return null;
  }

  updatePreferences(): void {
    if (this.preferencesForm.invalid) return;

    this.isUpdatingPreferences = true;
    this.preferencesMessage = '';

    const preferences = {
      theme: this.preferencesForm.value.theme,
      auto_save: this.preferencesForm.value.autoSave
    };

    this.apiService.put('/auth/preferences', preferences).subscribe({
      next: () => {
        this.isUpdatingPreferences = false;
        this.preferencesMessage = 'Preferências atualizadas com sucesso';
        setTimeout(() => this.preferencesMessage = '', 3000);
      },
      error: (error) => {
        this.isUpdatingPreferences = false;
        console.error('Failed to update preferences:', error);
      }
    });
  }

  changePassword(): void {
    if (this.passwordForm.invalid) {
      this.markPasswordFormTouched();
      return;
    }

    this.isChangingPassword = true;
    this.passwordErrorMessage = '';
    this.passwordSuccessMessage = '';

    const passwordData = {
      current_password: this.passwordForm.value.currentPassword,
      new_password: this.passwordForm.value.newPassword
    };

    this.apiService.put('/auth/change-password', passwordData).subscribe({
      next: () => {
        this.isChangingPassword = false;
        this.passwordSuccessMessage = 'Senha alterada com sucesso';
        this.resetPasswordForm();
        setTimeout(() => this.passwordSuccessMessage = '', 3000);
      },
      error: (error) => {
        this.isChangingPassword = false;
        this.passwordErrorMessage = error.message || 'Falha ao alterar a senha';
      }
    });
  }

  resetPasswordForm(): void {
    this.passwordForm.reset();
    this.passwordErrorMessage = '';
    this.passwordSuccessMessage = '';
  }

  refreshSession(): void {
    // Redirect to login for session refresh
    this.logout();
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/auth/login']);
  }

  private markPasswordFormTouched(): void {
    Object.keys(this.passwordForm.controls).forEach(key => {
      const control = this.passwordForm.get(key);
      control?.markAsTouched();
    });
  }
}
