import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { Character, CharacterService } from '../../../services/character.service';
import { ConfirmService } from '../../../services/confirm.service';
import { IconComponent } from '../../../components/icon/icon';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-character-list',
  imports: [RouterLink, IconComponent],
  templateUrl: './character-list.html',
  styleUrl: './character-list.css',
})
export class CharacterListComponent implements OnInit {
  characters = signal<Character[]>([]);
  loading = signal(true);
  error = signal('');

  private confirmService = inject(ConfirmService);
  private toast = inject(ToastService);

  constructor(
    public auth: AuthService,
    private characterService: CharacterService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.characterService.listCharacters().subscribe({
      next: (list) => {
        this.characters.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Erro ao carregar personagens.');
        this.loading.set(false);
      },
    });
  }

  async delete(char: Character): Promise<void> {
    const ok = await this.confirmService.ask({
      title: 'Remover personagem?',
      message: `"${char.name}" será permanentemente excluído. Esta ação não pode ser desfeita.`,
      confirmText: 'Remover',
      danger: true,
    });
    if (!ok) return;

    this.characterService.deleteCharacter(char.id).subscribe({
      next: () => {
        this.characters.update((list) => list.filter((c) => c.id !== char.id));
        this.toast.success(`"${char.name}" foi removido.`);
      },
      error: () => this.toast.error('Não foi possível remover o personagem.'),
    });
  }

  logout(): void {
    this.auth.logout();
  }
}
