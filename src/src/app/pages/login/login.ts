import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { HttpErrorResponse } from '@angular/common/http';
import { ThemeToggleComponent } from '../../components/theme-toggle/theme-toggle';
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, ThemeToggleComponent],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  loading = signal(false);
  error = signal('');

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set('');

    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => this.router.navigate(['/personagens']),
      error: (err: HttpErrorResponse) => {
        this.error.set(
          err.status === 401
            ? 'E-mail ou senha incorretos.'
            : err.status === 429
              ? 'Muitas tentativas. Aguarde um minuto.'
              : 'Erro ao fazer login. Tente novamente.'
        );
        this.loading.set(false);
      },
    });
  }

  get email() { return this.form.controls.email; }
  get password() { return this.form.controls.password; }
}
