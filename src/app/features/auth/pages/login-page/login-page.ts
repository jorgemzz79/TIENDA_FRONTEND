import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login-page.html',
  styleUrl: './login-page.scss'
})
export class LoginPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]]
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const username = this.form.controls.username.value?.trim() ?? '';
    const password = this.form.controls.password.value ?? '';

    this.loading.set(true);
    this.errorMessage.set(null);

    this.authService.login({ username, password }).subscribe({
      next: () => {
        this.authService.getMe().subscribe({
          next: () => {
            this.loading.set(false);
            this.router.navigate(['/']);
          },
          error: () => {
            this.loading.set(false);
            this.errorMessage.set('No se pudo recuperar la sesión del usuario.');
            this.authService.clearSession();
          }
        });
      },
      error: (error) => {
        this.loading.set(false);

        if (error?.status === 401) {
          this.errorMessage.set('Usuario o contraseña incorrectos.');
          return;
        }

        this.errorMessage.set('Ocurrió un error al iniciar sesión.');
      }
    });
  }
}