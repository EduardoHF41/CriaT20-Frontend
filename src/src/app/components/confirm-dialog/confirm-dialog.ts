import { Component, HostListener, inject } from '@angular/core';
import { ConfirmService } from '../../services/confirm.service';

@Component({
  selector: 'app-confirm-dialog',
  imports: [],
  template: `
    @if (svc.request(); as req) {
      <div
        class="confirm-backdrop"
        (click)="svc.respond(false)"
      >
        <div
          class="confirm-card"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-title"
          aria-describedby="confirm-msg"
          (click)="$event.stopPropagation()"
        >
          <h3 id="confirm-title" class="confirm-title">{{ req.title }}</h3>
          <p id="confirm-msg" class="confirm-msg">{{ req.message }}</p>
          <div class="confirm-actions">
            <button
              type="button"
              class="btn-ghost"
              (click)="svc.respond(false)"
              autofocus
            >
              {{ req.cancelText ?? 'Cancelar' }}
            </button>
            <button
              type="button"
              class="btn-primary"
              [class.is-danger]="req.danger"
              (click)="svc.respond(true)"
            >
              {{ req.confirmText ?? 'Confirmar' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .confirm-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.72);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
      z-index: 1000;
      animation: fade-in 0.16s ease;
    }

    .confirm-card {
      width: 100%;
      max-width: 420px;
      background: var(--surface);
      border: 1px solid var(--border-strong);
      border-radius: var(--r-lg);
      padding: 1.75rem 1.75rem 1.5rem;
      box-shadow:
        0 0 48px rgba(139, 26, 26, 0.28),
        0 0 0 1px rgba(139, 26, 26, 0.12) inset,
        0 8px 32px rgba(0, 0, 0, 0.6);
      animation: pop-in 0.18s ease;
    }

    .confirm-title {
      font-family: var(--font-heading);
      font-size: 1.1rem;
      letter-spacing: 0.06em;
      color: var(--text);
      margin: 0 0 0.5rem;
    }

    .confirm-msg {
      font-size: var(--text-sm);
      color: var(--text-sub);
      line-height: 1.55;
      margin: 0 0 1.5rem;
    }

    .confirm-actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.625rem;
    }

    .btn-primary.is-danger {
      background: linear-gradient(160deg, #c0392b 0%, #8b1a1a 100%);
      border-color: rgba(220, 80, 60, 0.5);
    }

    .btn-primary.is-danger:hover:not(:disabled) {
      background: linear-gradient(160deg, #d04030 0%, #a82020 100%);
      box-shadow: 0 0 22px rgba(192, 57, 43, 0.5), 0 2px 8px rgba(0, 0, 0, 0.4);
    }

    @keyframes fade-in {
      from { opacity: 0; }
      to   { opacity: 1; }
    }

    @keyframes pop-in {
      from { opacity: 0; transform: scale(0.96); }
      to   { opacity: 1; transform: scale(1); }
    }
  `],
})
export class ConfirmDialogComponent {
  svc = inject(ConfirmService);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.svc.request()) this.svc.respond(false);
  }
}
