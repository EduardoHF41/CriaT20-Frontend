import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { Character, CharacterService } from '../../../services/character.service';
import { ConfirmService } from '../../../services/confirm.service';
import { IconComponent } from '../../../components/icon/icon';
import { ToastService } from '../../../services/toast.service';
import { ThemeToggleComponent } from '../../../components/theme-toggle/theme-toggle';

const CLASS_KEY_MAP: Record<string, string> = {
  'Mago': 'mago', 'Arcanista': 'arcanista', 'Bárbaro': 'barbaro',
  'Guerreiro': 'guerreiro', 'Ladino': 'ladino', 'Clérigo': 'clerigo',
  'Paladino': 'paladino', 'Bardo': 'bardo', 'Druida': 'druida',
  'Caçador': 'cacador', 'Bucaneiro': 'bucaneiro', 'Cavaleiro': 'cavaleiro',
  'Inventor': 'inventor', 'Lutador': 'lutador', 'Nobre': 'nobre',
};

const FILTER_PILLS = [
  { label: 'Todas', value: 'todas' },
  { label: 'Magos', value: 'Mago' },
  { label: 'Guerreiros', value: 'Guerreiro' },
  { label: 'Bárbaros', value: 'Bárbaro' },
  { label: 'Clérigos', value: 'Clérigo' },
  { label: 'Ladinos', value: 'Ladino' },
];

@Component({
  selector: 'app-character-list',
  imports: [RouterLink, IconComponent, ThemeToggleComponent],
  templateUrl: './character-list.html',
  styleUrl: './character-list.css',
})
export class CharacterListComponent implements OnInit {
  characters = signal<Character[]>([]);
  loading = signal(true);
  error = signal('');
  selectedClass = signal('todas');
  searchQuery = signal('');

  readonly filterPills = FILTER_PILLS;

  filteredChars = computed(() => {
    let list = this.characters();
    const cls = this.selectedClass();
    const q = this.searchQuery().toLowerCase();
    if (cls !== 'todas') {
      list = list.filter(c => c.character_class.name === cls);
    }
    if (q) {
      list = list.filter(c => c.name.toLowerCase().includes(q));
    }
    return list;
  });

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

  classKey(name: string): string {
    return CLASS_KEY_MAP[name] ?? '';
  }

  topAttrs(char: Character): string[] {
    const attrs: [string, number][] = [
      ['For', char.strength],
      ['Des', char.dexterity],
      ['Con', char.constitution],
      ['Int', char.intelligence],
      ['Sab', char.wisdom],
      ['Car', char.charisma],
    ];
    return attrs.sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
  }

  onSearch(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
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
