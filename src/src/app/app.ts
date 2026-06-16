import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmDialogComponent } from './components/confirm-dialog/confirm-dialog';
import { ToastComponent } from './components/toast/toast';
import { ThemeService } from './services/theme.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ConfirmDialogComponent, ToastComponent],
  template: '<router-outlet /><app-confirm-dialog /><app-toast />',
})
export class App {
  // Instancia o serviço para aplicar o tema salvo logo no início.
  private theme = inject(ThemeService);
}
