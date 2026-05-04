import { Component, inject } from '@angular/core';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-toast',
  imports: [],
  template: `
    <div class="toast-stack" aria-live="polite" aria-atomic="false">
      @for (t of svc.toasts(); track t.id) {
        <div class="toast" [class]="'toast-' + t.kind" role="status">
          <span class="toast-icon" aria-hidden="true">
            @switch (t.kind) {
              @case ('success') { ✓ }
              @case ('error')   { ! }
              @case ('info')    { i }
            }
          </span>
          <span class="toast-msg">{{ t.message }}</span>
          <button
            type="button"
            class="toast-close"
            (click)="svc.dismiss(t.id)"
            aria-label="Fechar notificação"
          >×</button>
        </div>
      }
    </div>
  `,
  styles: [`
    .toast-stack {
      position: fixed;
      bottom: 1.25rem;
      right: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.625rem;
      z-index: 1100;
      pointer-events: none;
      max-width: min(420px, calc(100vw - 2.5rem));
    }

    .toast {
      pointer-events: auto;
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.75rem 0.875rem 0.75rem 1rem;
      background: var(--surface-raised);
      border: 1px solid var(--border-strong);
      border-left-width: 3px;
      border-radius: var(--r-sm);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(139, 26, 26, 0.06) inset;
      font-size: var(--text-sm);
      color: var(--text);
      animation: toast-in 0.22s ease;
    }

    .toast-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.25rem;
      height: 1.25rem;
      border-radius: 50%;
      font-weight: 700;
      font-size: var(--text-xs);
      flex-shrink: 0;
      font-family: var(--font-heading);
    }

    .toast-msg {
      flex: 1;
      line-height: 1.4;
    }

    .toast-close {
      background: transparent;
      border: 0;
      color: var(--text-muted);
      cursor: pointer;
      font-size: 1.1rem;
      line-height: 1;
      padding: 0.15rem 0.35rem;
      border-radius: var(--r-xs);
      transition: color var(--t), background var(--t);
    }

    .toast-close:hover {
      color: var(--text);
      background: rgba(255, 255, 255, 0.06);
    }

    /* ── Variants ───────────────────────────────────────── */
    .toast-success {
      border-left-color: #4caf72;
    }
    .toast-success .toast-icon {
      background: rgba(76, 175, 114, 0.18);
      color: #6dd093;
    }

    .toast-error {
      border-left-color: var(--accent);
    }
    .toast-error .toast-icon {
      background: rgba(192, 57, 43, 0.2);
      color: var(--accent-light);
    }

    .toast-info {
      border-left-color: var(--def-color);
    }
    .toast-info .toast-icon {
      background: rgba(168, 152, 120, 0.18);
      color: var(--def-color);
      font-style: italic;
    }

    @keyframes toast-in {
      from {
        opacity: 0;
        transform: translateX(20px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }

    @media (max-width: 540px) {
      .toast-stack {
        bottom: 0.75rem;
        right: 0.75rem;
        left: 0.75rem;
        max-width: none;
      }
    }
  `],
})
export class ToastComponent {
  svc = inject(ToastService);
}
