import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import {
  Campaign,
  Character,
  CharacterDetail,
  CharacterService,
} from '../../services/character.service';
import { ConfirmService } from '../../services/confirm.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-campaigns',
  imports: [RouterLink, ReactiveFormsModule],
  templateUrl: './campaigns.html',
  styleUrl: './campaigns.css',
})
export class CampaignsComponent implements OnInit {
  private service = inject(CharacterService);
  private fb = inject(FormBuilder);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);
  readonly auth = inject(AuthService);

  campaigns = signal<Campaign[]>([]);
  myCharacters = signal<Character[]>([]);
  loading = signal(true);

  selected = signal<Campaign | null>(null);
  party = signal<CharacterDetail[]>([]);
  loadingParty = signal(false);

  showCreate = signal(false);
  showJoin = signal(false);

  createForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
  });
  joinForm = this.fb.group({
    invite_code: ['', [Validators.required]],
  });

  ngOnInit(): void {
    this.reload();
    this.service.listCharacters().subscribe((cs) => this.myCharacters.set(cs));
  }

  reload(): void {
    this.loading.set(true);
    this.service.listCampaigns().subscribe({
      next: (cs) => {
        this.campaigns.set(cs);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  create(): void {
    if (this.createForm.invalid) return;
    const { name, description } = this.createForm.value;
    this.service.createCampaign(name!, description ?? undefined).subscribe({
      next: (c) => {
        this.toast.success(`Campanha "${c.name}" criada.`);
        this.createForm.reset();
        this.showCreate.set(false);
        this.reload();
      },
      error: () => this.toast.error('Não foi possível criar a campanha.'),
    });
  }

  join(): void {
    if (this.joinForm.invalid) return;
    const code = this.joinForm.value.invite_code!.trim().toUpperCase();
    this.service.joinCampaign(code).subscribe({
      next: (c) => {
        this.toast.success(`Você entrou em "${c.name}".`);
        this.joinForm.reset();
        this.showJoin.set(false);
        this.reload();
      },
      error: (e) => this.toast.error(e?.error?.errors?.invite_code?.[0] ?? 'Código inválido.'),
    });
  }

  select(c: Campaign): void {
    this.selected.set(c);
    this.party.set([]);
    if (c.is_gm) {
      this.loadingParty.set(true);
      this.service.getParty(c.id).subscribe({
        next: (res) => {
          this.party.set(res.characters);
          this.loadingParty.set(false);
        },
        error: () => this.loadingParty.set(false),
      });
    }
  }

  isInSelected(char: Character): boolean {
    const sel = this.selected();
    return !!sel && (char as any).campaign_id === sel.id;
  }

  toggleCharacter(char: Character): void {
    const sel = this.selected();
    if (!sel) return;
    const target = this.isInSelected(char) ? null : sel.id;
    this.service.setCharacterCampaign(char.id, target).subscribe({
      next: (updated) => {
        // atualiza o campaign_id na lista local
        this.myCharacters.update((list) =>
          list.map((c) => (c.id === char.id ? { ...c, campaign_id: (updated as any).campaign_id } : c))
        );
        this.toast.success(target ? 'Ficha adicionada à campanha.' : 'Ficha removida da campanha.');
        if (sel.is_gm) this.select(sel);
      },
      error: () => this.toast.error('Não foi possível atualizar a ficha.'),
    });
  }

  async leave(c: Campaign): Promise<void> {
    const isGm = c.is_gm;
    const ok = await this.confirm.ask({
      title: isGm ? 'Excluir campanha?' : 'Sair da campanha?',
      message: isGm
        ? `A campanha "${c.name}" será excluída para todos.`
        : `Você sairá de "${c.name}".`,
      confirmText: isGm ? 'Excluir' : 'Sair',
      danger: true,
    });
    if (!ok) return;

    this.service.leaveCampaign(c.id).subscribe({
      next: () => {
        this.toast.success(isGm ? 'Campanha excluída.' : 'Você saiu da campanha.');
        if (this.selected()?.id === c.id) this.selected.set(null);
        this.reload();
      },
      error: () => this.toast.error('Operação não concluída.'),
    });
  }

  copyInvite(code?: string): void {
    if (!code) return;
    navigator.clipboard?.writeText(code);
    this.toast.success('Código copiado.');
  }

  logout(): void {
    this.auth.logout();
  }
}
