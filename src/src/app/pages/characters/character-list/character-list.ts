import { Component, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { Character, CharacterService } from '../../../services/character.service';

@Component({
  selector: 'app-character-list',
  imports: [RouterLink],
  templateUrl: './character-list.html',
  styleUrl: './character-list.css',
})
export class CharacterListComponent implements OnInit {
  characters = signal<Character[]>([]);
  loading = signal(true);
  error = signal('');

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

  delete(id: number): void {
    if (!confirm('Remover este personagem?')) return;

    this.characterService.deleteCharacter(id).subscribe({
      next: () =>
        this.characters.update((list) => list.filter((c) => c.id !== id)),
    });
  }

  logout(): void {
    this.auth.logout();
  }
}
