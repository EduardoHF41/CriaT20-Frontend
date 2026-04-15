import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

// ── Races / Classes / Origins ─────────────────────────────────────────────────

export interface AttributeModifiers {
  fixed: Record<string, number> | null;
  flexible: { count: number; value: number; exclude: string[] } | null;
  subtypes?: Record<string, Record<string, number>>;
}

export interface Race {
  id: number;
  name: string;
  description: string;
  attribute_modifiers: AttributeModifiers | null;
}

export interface ClassPower {
  name: string;
  description: string;
}

export interface ClassSpell {
  name: string;
  description: string;
  circle: number;
  mp_cost: number;
}

export interface CharacterClass {
  id: number;
  name: string;
  description: string;
  hp_per_level: number;
  mp_per_level: number;
  key_attribute: string;
  initial_skills: string | null;
  available_powers: ClassPower[] | null;
  powers_at_creation: number;
  is_spellcaster: boolean;
  spell_school: string | null;
  available_spells: ClassSpell[] | null;
  initial_spells: number;
}

export interface OriginFeature {
  id: number;
  origin_id: number;
  category: 'item' | 'skill' | 'power' | 'status';
  name: string;
  description: string;
  is_unique: boolean;
}

export interface Origin {
  id: number;
  name: string;
  description: string;
  origin_trait: string;
  origin_features: OriginFeature[];
}

// ── Sheet items (stored as JSON arrays on the character) ──────────────────────

export interface Weapon {
  id: string;
  name: string;
  type: 'melee' | 'ranged' | 'magic';
  attack_bonus: number;
  damage_dice: string;  // e.g. "2d6"
  damage_bonus: number;
  critical: string;     // e.g. "20/×2"
}

export interface Spell {
  id: string;
  name: string;
  description: string;
  mp_cost: number;
  effect_type: 'damage' | 'healing' | 'utility';
  damage_dice: string;  // empty string when not applicable
  damage_bonus: number;
}

export interface Power {
  id: string;
  name: string;
  description: string;
}

export interface BagItem {
  id: string;
  name: string;
  description: string;
  quantity: number;
  weight: number;
}

// ── Character ─────────────────────────────────────────────────────────────────

export interface Character {
  id: number;
  name: string;
  avatar_url: string | null;
  level: number;
  race: Race;
  character_class: CharacterClass;
  origin: Origin;
  max_hp: number;
  max_mp: number;
  defense: number;
  size: string;
  displacement: string;
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
  deity?: string;
  concept?: string;
}

/** Full character detail — includes mutable sheet state. */
export interface CharacterDetail extends Character {
  current_hp: number | null;
  current_mp: number | null;
  money_gold: number;
  money_silver: number;
  money_copper: number;
  weapons: Weapon[];
  equipment: BagItem[];
  spells: Spell[];
  powers: Power[];
  trained_skills: string[];
  origin_benefits: string[];
}

export interface CharacterStatePayload {
  current_hp?: number;
  current_mp?: number;
  money_gold?: number;
  money_silver?: number;
  money_copper?: number;
  weapons?: Weapon[];
  equipment?: BagItem[];
  spells?: Spell[];
  powers?: Power[];
  avatar_url?: string | null;
}

// ── Creation flow ─────────────────────────────────────────────────────────────

export interface CreationOptions {
  steps: { order: number; key: string; title: string }[];
  attribute_rules: { methods: string[]; point_buy_budget: number };
  races: Race[];
  classes: CharacterClass[];
  origins: Origin[];
}

export interface CharacterPayload {
  name: string;
  level: number;
  race_id: number;
  class_id: number;
  origin_id: number;
  attribute_method: 'point_buy' | 'rolled';
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
  deity?: string;
  concept?: string;
  origin_benefits?: string[];
  trained_skills?: string[];
  powers?: string[];
  equipment?: string[];
  spells?: string[];
}

// ── Service ───────────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class CharacterService {
  constructor(private http: HttpClient) {}

  getCreationOptions(): Observable<CreationOptions> {
    return this.http.get<CreationOptions>(
      `${environment.apiUrl}/character-creation/options`
    );
  }

  listCharacters(): Observable<Character[]> {
    return this.http.get<Character[]>(`${environment.apiUrl}/characters`);
  }

  getCharacter(id: number): Observable<CharacterDetail> {
    return this.http.get<CharacterDetail>(`${environment.apiUrl}/characters/${id}`);
  }

  createCharacter(data: CharacterPayload): Observable<Character> {
    return this.http.post<Character>(`${environment.apiUrl}/characters`, data);
  }

  updateCharacterState(id: number, data: CharacterStatePayload): Observable<CharacterDetail> {
    return this.http.patch<CharacterDetail>(
      `${environment.apiUrl}/characters/${id}/state`,
      data
    );
  }

  deleteCharacter(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `${environment.apiUrl}/characters/${id}`
    );
  }
}
