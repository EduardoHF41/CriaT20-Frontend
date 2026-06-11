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
  school?: string;   // presente quando a classe tem múltiplas escolas (ex: Arcanista)
}

export interface ClassSkillsData {
  fixed:      string[];
  or_groups:  string[][];
  free_count: number;
}

export interface CharacterClass {
  id: number;
  name: string;
  description: string;
  hp_per_level: number;
  mp_per_level: number;
  key_attribute: string;
  initial_skills: string | null;
  initial_skills_data: ClassSkillsData | null;
  available_powers: ClassPower[] | null;
  powers_at_creation: number;
  is_spellcaster: boolean;
  spell_school: string | null;
  available_spells: ClassSpell[] | null;
  initial_spells: number;
  spell_schools_to_choose: number;   // 0 = livre; N = jogador escolhe N escolas
  magic_tradition?: 'arcana' | 'divina' | null;
  spellcasting_attribute?: string | null;
  base_skill_count?: number;         // perícias da classe (sem o mod de INT)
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
  // Vínculo opcional ao catálogo (habilita o cast oficial + aprimoramentos)
  spell_id?: number;
  school?: string;
  circle?: number;
  tradition?: string;
  execution?: string;
  range?: string;
  target_area?: string | null;
  duration?: string;
  resistance?: string | null;
  enhancements?: SpellEnhancement[] | null;
}

export interface Power {
  id: string;
  name: string;
  description: string;
  notes?: string | null;
  power_id?: number;
  type?: string;
  category?: string | null;
}

export interface BagItem {
  id: string;
  name: string;
  description: string;
  quantity: number;
  weight: number;
}

// ── Computed sheet data (calculado no backend, anexado ao personagem) ─────────

/** Perícia calculada — vinda de char.skills (SkillService). */
export interface ComputedSkill {
  skill: string;            // nome (com especialização, ex.: "Ofício (Alquimia)")
  base_skill: string;       // perícia-base do catálogo
  key_attribute: string;
  trained: boolean;
  trained_only: boolean;
  is_variable: boolean;
  usable: boolean;          // false = somente treinada e não treinada
  half_level: number;
  attribute_modifier: number;
  training_bonus: number;
  misc_bonus: number;
  armor_penalty: number;
  total: number | null;     // null quando não utilizável
}

/** Ataque calculado — vindo de char.attacks (AttackService). */
export interface ComputedAttack {
  name: string;
  category: 'melee' | 'ranged';
  attack_attribute: 'strength' | 'dexterity';
  proficient: boolean;
  attack_bonus: number;
  attack_display: string;   // ex.: "+14"
  attack_breakdown: {
    half_level: number;
    attribute_modifier: number;
    training_bonus: number;
    weapon_bonus: number;
    temp_modifier: number;
    armor_penalty: number;
    proficiency_penalty: number;
  };
  damage: string;           // ex.: "1d8+7"
  damage_breakdown: {
    dice: string;
    strength_modifier: number;
    weapon_bonus: number;
    temp_modifier: number;
  };
  damage_type: string;
  threat_range: string;     // ex.: "19-20"
  threat_range_min: number;
  crit_multiplier: string;  // ex.: "x2"
  range: string | null;
  properties: string[];
}

export interface SpellDc {
  value: number;
  attribute: string;
  tradition: string | null;
  breakdown: { base: number; half_level: number; attribute_modifier: number };
}

/** Resumo de inventário/carga — vindo de char.inventory (InventoryService). */
export interface InventorySummary {
  max_load: number;
  used_load: number;
  free_load: number;
  status: 'leve' | 'pesado' | 'sobrecarga';
  overloaded: boolean;
  penalty: string | null;
  equipped: any[];
  backpack: any[];
  consumables: any[];
}

export interface RacialPower {
  id: number;
  name: string;
  description: string;
  prerequisites: PowerPrerequisites | null;
}

// ── Catálogos de referência (endpoints próprios + creation/options) ────────────

export interface CatalogSkill {
  id: number;
  name: string;
  key_attribute: string;
  trained_only: boolean;
  armor_penalty: boolean;
  is_variable: boolean;
  description: string | null;
}

export interface CatalogWeapon {
  id: number;
  name: string;
  category: 'melee' | 'ranged';
  proficiency: string | null;
  damage_dice: string;
  damage_type: string;
  threat_range: number;
  crit_multiplier: number;
  range: string | null;
  attack_attribute: 'strength' | 'dexterity';
  add_strength_damage: boolean;
  two_handed: boolean;
  properties: string[] | null;
}

/** Arma como gravada em character.weapons (instância, com sobrescritas opcionais). */
export interface WeaponInstance {
  id?: string;
  name: string;
  catalog_id?: number | null;
  category?: 'melee' | 'ranged';
  attack_attribute?: 'strength' | 'dexterity';
  damage_dice?: string;
  damage_type?: string;
  threat_range?: number;
  crit_multiplier?: number;
  range?: string | null;
  attack_bonus?: number;
  damage_bonus?: number;
  add_strength_damage?: boolean;
  two_handed?: boolean;
  proficient?: boolean;
  properties?: string[];
}

export interface PowerPrerequisites {
  min_level?: number;
  attributes?: Record<string, number>;
  skills?: string[];
  powers?: string[];
  deity?: string;
  text?: string;
}

export interface CatalogPower {
  id: number;
  name: string;
  type: 'geral' | 'tormenta' | 'racial';
  category: 'combate' | 'destino' | 'magia' | 'concedido' | null;
  race_id: number | null;
  prerequisites: PowerPrerequisites | null;
  description: string;
}

export interface PrereqCheck {
  met: boolean;
  requirements: { type: string; label: string; met: boolean }[];
}

export interface SpellEnhancement {
  cost: number;
  description: string;
}

export interface CatalogItem {
  id: number;
  name: string;
  type: 'armor' | 'shield' | 'gear' | 'consumable' | 'material' | 'esoteric' | 'modification';
  subtype: string | null;
  price: number;
  spaces: number;
  data: Record<string, any> | null;
  description: string | null;
}

export interface CatalogSpell {
  id: number;
  name: string;
  tradition: 'arcana' | 'divina' | 'universal';
  school: string;
  circle: number;
  mp_cost: number;
  execution: string;
  range: string;
  target_area: string | null;
  duration: string;
  resistance: string | null;
  description: string;
  enhancements: SpellEnhancement[] | null;
}

export interface CastResult {
  cost: { base: number; enhancements: number; total: number };
  current_mp: number;
  remaining: number;
  can_cast: boolean;
  alert: string | null;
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

  // Campos calculados no backend (anexados via $appends)
  skills?: ComputedSkill[];
  attacks?: ComputedAttack[];
  racial_powers?: RacialPower[];
  spell_dc?: SpellDc | null;
  inventory?: InventorySummary;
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
  racial_flex_choices: string[];
  racial_subtype: string | null;

  // Combate / perícias
  armor_penalty?: number;
  skill_bonuses?: Record<string, number>;
  temp_attack_modifier?: number;
  temp_damage_modifier?: number;
  extra_attacks?: number;
}

// ── Level-up ──────────────────────────────────────────────────────────────────

export interface LevelUpPreview {
  next_level: number;
  hp_gain: number;
  mp_gain: number;
  needs_attr_boost: boolean;
  available_powers: ClassPower[];
  available_spells: ClassSpell[];
  is_spellcaster: boolean;
}

export interface LevelUpPayload {
  power?: string | null;
  attribute_boost?: {
    primary: string;
    secondary?: string | null;
  } | null;
  new_skill?: string | null;
  new_spell?: string | null;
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

export interface Deity {
  id: number;
  name: string;
  title?: string;
  description?: string;
}

export interface CreationOptions {
  steps: { order: number; key: string; title: string }[];
  attribute_rules: { methods: string[]; point_buy_budget: number };
  races: Race[];
  classes: CharacterClass[];
  origins: Origin[];
  deities?: Deity[];
  skills?: CatalogSkill[];
  weapons?: CatalogWeapon[];
  powers?: CatalogPower[];
  spells?: CatalogSpell[];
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
  racial_flex_choices?: string[];
  racial_subtype?: string | null;
  origin_benefits?: string[];
  trained_skills?: string[];
  chosen_spell_school?: string | null;
  chosen_spell_schools?: string[];
  powers?: string[];
  equipment?: string[];
  spells?: string[];
}

// ── Campanhas / Painel do Mestre ──────────────────────────────────────────────

export interface Campaign {
  id: number;
  name: string;
  description: string | null;
  gm_user_id: number;
  invite_code?: string;           // visível apenas ao mestre
  is_gm: boolean;
  characters_count?: number;
  gm?: { id: number; name: string };
  members?: { id: number; name: string }[];
  created_at?: string;
}

export interface PartyResponse {
  campaign: Campaign;
  characters: CharacterDetail[];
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

  getLevelUpPreview(id: number): Observable<LevelUpPreview> {
    return this.http.get<LevelUpPreview>(
      `${environment.apiUrl}/characters/${id}/levelup/preview`
    );
  }

  levelUp(id: number, data: LevelUpPayload): Observable<CharacterDetail> {
    return this.http.post<CharacterDetail>(
      `${environment.apiUrl}/characters/${id}/levelup`,
      data
    );
  }

  deleteCharacter(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `${environment.apiUrl}/characters/${id}`
    );
  }

  /** Exporta a ficha em PDF (blob autenticado via interceptor). */
  getCharacterPdf(id: number): Observable<Blob> {
    return this.http.get(`${environment.apiUrl}/characters/${id}/export/pdf`, {
      responseType: 'blob',
    });
  }

  // ── Catálogos de referência ─────────────────────────────────────────────────

  getSkillsCatalog(): Observable<CatalogSkill[]> {
    return this.http.get<CatalogSkill[]>(`${environment.apiUrl}/skills`);
  }

  getWeaponsCatalog(): Observable<CatalogWeapon[]> {
    return this.http.get<CatalogWeapon[]>(`${environment.apiUrl}/weapons`);
  }

  getItemsCatalog(type?: string): Observable<CatalogItem[]> {
    const params: Record<string, string> = {};
    if (type) params['type'] = type;
    return this.http.get<CatalogItem[]>(`${environment.apiUrl}/items`, { params });
  }

  getPowersCatalog(filters?: { type?: string; category?: string; race_id?: number }): Observable<CatalogPower[]> {
    const params: Record<string, string> = {};
    if (filters?.type) params['type'] = filters.type;
    if (filters?.category) params['category'] = filters.category;
    if (filters?.race_id != null) params['race_id'] = String(filters.race_id);
    return this.http.get<CatalogPower[]>(`${environment.apiUrl}/powers`, { params });
  }

  getSpellsCatalog(filters?: { tradition?: string; school?: string; circle?: number }): Observable<CatalogSpell[]> {
    const params: Record<string, string> = {};
    if (filters?.tradition) params['tradition'] = filters.tradition;
    if (filters?.school) params['school'] = filters.school;
    if (filters?.circle != null) params['circle'] = String(filters.circle);
    return this.http.get<CatalogSpell[]>(`${environment.apiUrl}/spells`, { params });
  }

  // ── Poderes do personagem (pré-requisitos + notas) ──────────────────────────

  checkPowerPrereq(characterId: number, powerId: number): Observable<PrereqCheck> {
    return this.http.get<PrereqCheck>(
      `${environment.apiUrl}/characters/${characterId}/powers/${powerId}/check`
    );
  }

  addPower(characterId: number, powerId: number, notes?: string): Observable<CharacterDetail> {
    return this.http.post<CharacterDetail>(
      `${environment.apiUrl}/characters/${characterId}/powers`,
      { power_id: powerId, notes: notes ?? null }
    );
  }

  updatePowerNotes(characterId: number, instanceId: string, notes: string | null): Observable<CharacterDetail> {
    return this.http.patch<CharacterDetail>(
      `${environment.apiUrl}/characters/${characterId}/powers/${instanceId}`,
      { notes }
    );
  }

  removePower(characterId: number, instanceId: string): Observable<CharacterDetail> {
    return this.http.delete<CharacterDetail>(
      `${environment.apiUrl}/characters/${characterId}/powers/${instanceId}`
    );
  }

  // ── Conjuração (custo + CD + alerta de PM) ──────────────────────────────────

  previewCast(characterId: number, spellId: number, enhancements: number[] = []): Observable<any> {
    return this.http.post<any>(
      `${environment.apiUrl}/characters/${characterId}/spells/preview`,
      { spell_id: spellId, enhancements }
    );
  }

  cast(characterId: number, spellId: number, enhancements: number[] = []): Observable<any> {
    return this.http.post<any>(
      `${environment.apiUrl}/characters/${characterId}/spells/cast`,
      { spell_id: spellId, enhancements }
    );
  }

  // ── Campanhas / Painel do Mestre ────────────────────────────────────────────

  listCampaigns(): Observable<Campaign[]> {
    return this.http.get<Campaign[]>(`${environment.apiUrl}/campaigns`);
  }

  createCampaign(name: string, description?: string): Observable<Campaign> {
    return this.http.post<Campaign>(`${environment.apiUrl}/campaigns`, { name, description: description ?? null });
  }

  getCampaign(id: number): Observable<Campaign> {
    return this.http.get<Campaign>(`${environment.apiUrl}/campaigns/${id}`);
  }

  joinCampaign(inviteCode: string): Observable<Campaign> {
    return this.http.post<Campaign>(`${environment.apiUrl}/campaigns/join`, { invite_code: inviteCode });
  }

  getParty(id: number): Observable<PartyResponse> {
    return this.http.get<PartyResponse>(`${environment.apiUrl}/campaigns/${id}/party`);
  }

  leaveCampaign(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${environment.apiUrl}/campaigns/${id}/leave`);
  }

  setCharacterCampaign(characterId: number, campaignId: number | null): Observable<CharacterDetail> {
    return this.http.patch<CharacterDetail>(
      `${environment.apiUrl}/characters/${characterId}/campaign`,
      { campaign_id: campaignId }
    );
  }
}
