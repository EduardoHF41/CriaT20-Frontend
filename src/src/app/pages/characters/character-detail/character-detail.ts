import { Component, OnInit, OnDestroy, input, signal, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  CharacterService,
  CharacterDetail,
  Weapon,
  Spell,
  Power,
  BagItem,
} from '../../../services/character.service';
import { DiceService, DiceRollResult } from '../../../services/dice.service';
import { ImageUploadService } from '../../../services/image-upload.service';
import { ConfirmService } from '../../../services/confirm.service';
import { IconComponent } from '../../../components/icon/icon';

// ── Types ─────────────────────────────────────────────────────────────────────

type Tab = 'combate' | 'dados' | 'atributos' | 'magias' | 'poderes' | 'mochila';
type AttrKey = 'strength' | 'dexterity' | 'constitution' | 'intelligence' | 'wisdom' | 'charisma';

const ATTR_META: Record<AttrKey, { label: string; abbr: string }> = {
  strength:     { label: 'Força',        abbr: 'For' },
  dexterity:    { label: 'Destreza',     abbr: 'Des' },
  constitution: { label: 'Constituição', abbr: 'Con' },
  intelligence: { label: 'Inteligência', abbr: 'Int' },
  wisdom:       { label: 'Sabedoria',    abbr: 'Sab' },
  charisma:     { label: 'Carisma',      abbr: 'Car' },
};

interface T20Skill { name: string; attr: AttrKey; }

const T20_SKILLS: T20Skill[] = [
  { name: 'Acrobacia',     attr: 'dexterity'    },
  { name: 'Adestramento',  attr: 'charisma'     },
  { name: 'Atletismo',     attr: 'strength'     },
  { name: 'Atuação',       attr: 'charisma'     },
  { name: 'Cavalgar',      attr: 'dexterity'    },
  { name: 'Conhecimento',  attr: 'intelligence' },
  { name: 'Cura',          attr: 'wisdom'       },
  { name: 'Diplomacia',    attr: 'charisma'     },
  { name: 'Enganação',     attr: 'charisma'     },
  { name: 'Fortitude',     attr: 'constitution' },
  { name: 'Furtividade',   attr: 'dexterity'    },
  { name: 'Guerra',        attr: 'intelligence' },
  { name: 'Iniciativa',    attr: 'dexterity'    },
  { name: 'Intimidação',   attr: 'charisma'     },
  { name: 'Intuição',      attr: 'wisdom'       },
  { name: 'Investigação',  attr: 'intelligence' },
  { name: 'Ladinagem',     attr: 'dexterity'    },
  { name: 'Luta',          attr: 'strength'     },
  { name: 'Magia',         attr: 'intelligence' },
  { name: 'Misticismo',    attr: 'wisdom'       },
  { name: 'Natureza',      attr: 'wisdom'       },
  { name: 'Percepção',     attr: 'wisdom'       },
  { name: 'Pilotagem',     attr: 'dexterity'    },
  { name: 'Pontaria',      attr: 'dexterity'    },
  { name: 'Reflexos',      attr: 'dexterity'    },
  { name: 'Religião',      attr: 'wisdom'       },
  { name: 'Sobrevivência', attr: 'wisdom'       },
  { name: 'Vontade',       attr: 'wisdom'       },
];

// ── Component ─────────────────────────────────────────────────────────────────

@Component({
  selector: 'app-character-detail',
  imports: [ReactiveFormsModule, RouterLink, IconComponent],
  templateUrl: './character-detail.html',
  styleUrl: './character-detail.css',
})
export class CharacterDetailComponent implements OnInit, OnDestroy {
  private characterService = inject(CharacterService);
  readonly diceService     = inject(DiceService);
  readonly uploadService   = inject(ImageUploadService);
  private fb               = inject(FormBuilder);
  private confirmService   = inject(ConfirmService);

  /** Route param – populated via withComponentInputBinding */
  readonly id = input.required<string>();

  // ── Constants exposed to template ──────────────────────────
  readonly TABS: { key: Tab; label: string }[] = [
    { key: 'combate',   label: 'Combate'   },
    { key: 'dados',     label: 'Dados'     },
    { key: 'atributos', label: 'Atributos' },
    { key: 'magias',    label: 'Magias'    },
    { key: 'poderes',   label: 'Poderes'   },
    { key: 'mochila',   label: 'Mochila'   },
  ];
  readonly ATTR_KEYS: AttrKey[] = [
    'strength', 'dexterity', 'constitution',
    'intelligence', 'wisdom', 'charisma',
  ];
  readonly ATTR_META = ATTR_META;
  readonly SKILLS = T20_SKILLS;
  readonly DICE_TYPES = [4, 6, 8, 10, 12, 20];

  // ── UI state ────────────────────────────────────────────────
  activeTab = signal<Tab>('combate');
  loading   = signal(true);
  saving    = signal(false);
  error     = signal('');

  // ── Character base (loaded once) ────────────────────────────
  character = signal<CharacterDetail | null>(null);

  // ── Mutable sheet state ─────────────────────────────────────
  currentHp   = signal(0);
  currentMp   = signal(0);
  moneyGold   = signal(0);
  moneySilver = signal(0);
  moneyCopper = signal(0);
  weapons  = signal<Weapon[]>([]);
  spells   = signal<Spell[]>([]);
  powers   = signal<Power[]>([]);
  bagItems = signal<BagItem[]>([]);

  // ── Modals ──────────────────────────────────────────────────
  activeSpell = signal<Spell | null>(null);
  activePower = signal<Power | null>(null);

  // ── Add-form visibility ─────────────────────────────────────
  showAddWeapon = signal(false);
  showAddSpell  = signal(false);
  showAddPower  = signal(false);
  showAddItem   = signal(false);

  // ── Dice tab state ──────────────────────────────────────────
  diceCount    = signal(1);
  diceModifier = signal(0);
  lastRoll     = signal<DiceRollResult | null>(null);

  // ── Add forms ───────────────────────────────────────────────
  weaponForm = this.fb.nonNullable.group({
    name:         ['', [Validators.required, Validators.minLength(2)]],
    type:         ['melee' as 'melee' | 'ranged' | 'magic'],
    attack_bonus: [0],
    damage_dice:  ['1d6'],
    damage_bonus: [0],
    critical:     ['20/×2'],
  });

  spellForm = this.fb.nonNullable.group({
    name:         ['', [Validators.required, Validators.minLength(2)]],
    description:  [''],
    mp_cost:      [1, [Validators.required, Validators.min(0)]],
    effect_type:  ['damage' as 'damage' | 'healing' | 'utility'],
    damage_dice:  [''],
    damage_bonus: [0],
  });

  powerForm = this.fb.nonNullable.group({
    name:        ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
  });

  itemForm = this.fb.nonNullable.group({
    name:        ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
    quantity:    [1, [Validators.required, Validators.min(1)]],
    weight:      [0],
  });

  // ── Lifecycle ────────────────────────────────────────────────
  ngOnInit(): void {
    this.characterService.getCharacter(+this.id()).subscribe({
      next: (c) => {
        this.character.set(c);
        this.currentHp.set(c.current_hp ?? c.max_hp);
        this.currentMp.set(c.current_mp ?? c.max_mp);
        this.moneyGold.set(c.money_gold ?? 0);
        this.moneySilver.set(c.money_silver ?? 0);
        this.moneyCopper.set(c.money_copper ?? 0);
        this.weapons.set(Array.isArray(c.weapons) ? c.weapons : []);
        this.spells.set(Array.isArray(c.spells) ? c.spells as Spell[] : []);
        this.powers.set(Array.isArray(c.powers) ? c.powers as Power[] : []);
        this.bagItems.set(Array.isArray(c.equipment) ? c.equipment as BagItem[] : []);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Personagem não encontrado.');
        this.loading.set(false);
      },
    });
  }

  private saveTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnDestroy(): void {
    if (this.saveTimer) clearTimeout(this.saveTimer);
  }

  // ── Avatar upload ────────────────────────────────────────────

  async onAvatarFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file  = input.files?.[0];
    if (!file) return;

    const err = this.uploadService.validate(file, 2);
    if (err) { alert(err); return; }

    const path = `avatars/${this.id()}`;

    // Remove avatar antigo se existir
    const oldUrl = this.character()?.avatar_url;
    if (oldUrl) {
      const oldPath = this.uploadService.pathFromUrl(oldUrl);
      if (oldPath) await this.uploadService.delete(oldPath);
    }

    const url = await this.uploadService.upload(file, path);

    // Persiste no backend
    this.characterService.updateCharacterState(+this.id(), { avatar_url: url }).subscribe(c => {
      this.character.update(prev => prev ? { ...prev, avatar_url: url } : prev);
    });

    // Limpa o input para permitir re-upload do mesmo arquivo
    input.value = '';
  }

  // ── Computed helpers ─────────────────────────────────────────
  formatMod(v: number): string {
    return (v >= 0 ? '+' : '') + v;
  }

  get hpPercent(): number {
    const c = this.character();
    return c && c.max_hp > 0
      ? Math.max(0, Math.min(100, (this.currentHp() / c.max_hp) * 100))
      : 0;
  }

  get mpPercent(): number {
    const c = this.character();
    return c && c.max_mp > 0
      ? Math.max(0, Math.min(100, (this.currentMp() / c.max_mp) * 100))
      : 0;
  }

  getAttrVal(key: AttrKey): number {
    const c = this.character();
    if (!c) return 0;
    return (c[key] ?? 0) + (c.race?.attribute_modifiers?.fixed?.[key] ?? 0);
  }

  getSkillBonus(skill: T20Skill): number {
    const trained = (this.character()?.trained_skills ?? []).includes(skill.name);
    return this.getAttrVal(skill.attr) + (trained ? 5 : 0);
  }

  isTrained(name: string): boolean {
    return (this.character()?.trained_skills ?? []).includes(name);
  }

  // ── HP / MP controls ─────────────────────────────────────────
  adjustHp(delta: number): void {
    const c = this.character();
    if (!c) return;
    this.currentHp.update(v => Math.min(c.max_hp, Math.max(0, v + delta)));
    this.debounceSave();
  }

  adjustMp(delta: number): void {
    const c = this.character();
    if (!c) return;
    this.currentMp.update(v => Math.min(c.max_mp, Math.max(0, v + delta)));
    this.debounceSave();
  }

  fullHeal(): void {
    this.currentHp.set(this.character()?.max_hp ?? 0);
    this.debounceSave();
  }

  fullRestoreMp(): void {
    this.currentMp.set(this.character()?.max_mp ?? 0);
    this.debounceSave();
  }

  // ── Dice ─────────────────────────────────────────────────────
  rollDice(sides: number): void {
    const count = this.diceCount();
    const mod   = this.diceModifier();
    const label = `${count}d${sides}${mod !== 0 ? this.formatMod(mod) : ''}`;
    this.lastRoll.set(this.diceService.rollAndAdd(label, [{ sides, count }], mod));
  }

  rollD100(): void {
    const mod   = this.diceModifier();
    // T20 percentile: tens (0,10,20…90) + units (0–9), 00+0 = 100
    const tens  = Math.floor(Math.random() * 10) * 10;
    const units = Math.floor(Math.random() * 10);
    const value = tens === 0 && units === 0 ? 100 : tens + units;
    const result: DiceRollResult = {
      label: 'd100',
      rolls: [{ sides: 100, results: [tens, units] }],
      modifier: mod,
      total: value + mod,
      timestamp: new Date(),
    };
    this.lastRoll.set(result);
    this.diceService.addToHistory(result);
  }

  private rollAndGo(label: string, dice: { sides: number; count: number }[], mod: number): void {
    const result = this.diceService.rollAndAdd(label, dice, mod);
    this.lastRoll.set(result);
    this.activeTab.set('dados');
  }

  rollAttack(w: Weapon): void {
    this.rollAndGo(`Ataque: ${w.name}`, [{ sides: 20, count: 1 }], w.attack_bonus);
  }

  rollDamage(w: Weapon): void {
    const m = w.damage_dice.match(/^(\d+)d(\d+)$/);
    if (!m) return;
    this.rollAndGo(`Dano: ${w.name}`, [{ sides: +m[2], count: +m[1] }], w.damage_bonus);
  }

  rollSkill(skill: T20Skill): void {
    this.rollAndGo(`Perícia: ${skill.name}`, [{ sides: 20, count: 1 }], this.getSkillBonus(skill));
  }

  rollAttr(key: AttrKey): void {
    this.rollAndGo(ATTR_META[key].label, [{ sides: 20, count: 1 }], this.getAttrVal(key));
  }

  // ── Weapons ──────────────────────────────────────────────────
  addWeapon(): void {
    if (this.weaponForm.invalid) return;
    const v = this.weaponForm.getRawValue();
    this.weapons.update(list => [...list, { id: crypto.randomUUID(), ...v }]);
    this.weaponForm.reset({ type: 'melee', attack_bonus: 0, damage_dice: '1d6', damage_bonus: 0, critical: '20/×2' });
    this.showAddWeapon.set(false);
    this.debounceSave();
  }

  async removeWeapon(id: string): Promise<void> {
    const w = this.weapons().find(x => x.id === id);
    if (!w) return;
    const ok = await this.confirmService.ask({
      title: 'Remover arma?',
      message: `"${w.name}" será removida da ficha.`,
      confirmText: 'Remover',
      danger: true,
    });
    if (!ok) return;
    this.weapons.update(list => list.filter(w => w.id !== id));
    this.debounceSave();
  }

  // ── Spells ───────────────────────────────────────────────────
  addSpell(): void {
    if (this.spellForm.invalid) return;
    const v = this.spellForm.getRawValue();
    this.spells.update(list => [...list, { id: crypto.randomUUID(), ...v }]);
    this.spellForm.reset({ effect_type: 'damage', mp_cost: 1, damage_bonus: 0, damage_dice: '', description: '' });
    this.showAddSpell.set(false);
    this.debounceSave();
  }

  async removeSpell(id: string): Promise<void> {
    const s = this.spells().find(x => x.id === id);
    if (!s) return;
    const ok = await this.confirmService.ask({
      title: 'Remover magia?',
      message: `"${s.name}" será removida do grimório.`,
      confirmText: 'Remover',
      danger: true,
    });
    if (!ok) return;
    this.spells.update(list => list.filter(s => s.id !== id));
    this.debounceSave();
  }

  castSpell(spell: Spell): void {
    if (this.currentMp() < spell.mp_cost) return;
    this.currentMp.update(v => v - spell.mp_cost);
    this.activeSpell.set(null);
    if (spell.damage_dice) {
      const m = spell.damage_dice.match(/^(\d+)d(\d+)$/);
      if (m) {
        this.rollAndGo(
          `Magia: ${spell.name}`,
          [{ sides: +m[2], count: +m[1] }],
          spell.damage_bonus
        );
      }
    }
    this.debounceSave();
  }

  // ── Powers ───────────────────────────────────────────────────
  addPower(): void {
    if (this.powerForm.invalid) return;
    const v = this.powerForm.getRawValue();
    this.powers.update(list => [...list, { id: crypto.randomUUID(), ...v }]);
    this.powerForm.reset();
    this.showAddPower.set(false);
    this.debounceSave();
  }

  async removePower(id: string): Promise<void> {
    const p = this.powers().find(x => x.id === id);
    if (!p) return;
    const ok = await this.confirmService.ask({
      title: 'Remover poder?',
      message: `"${p.name}" será removido da ficha.`,
      confirmText: 'Remover',
      danger: true,
    });
    if (!ok) return;
    this.powers.update(list => list.filter(p => p.id !== id));
    this.debounceSave();
  }

  // ── Bag ──────────────────────────────────────────────────────
  addItem(): void {
    if (this.itemForm.invalid) return;
    const v = this.itemForm.getRawValue();
    this.bagItems.update(list => [...list, { id: crypto.randomUUID(), ...v }]);
    this.itemForm.reset({ quantity: 1, weight: 0, description: '' });
    this.showAddItem.set(false);
    this.debounceSave();
  }

  async removeItem(id: string): Promise<void> {
    const i = this.bagItems().find(x => x.id === id);
    if (!i) return;
    const ok = await this.confirmService.ask({
      title: 'Remover item?',
      message: `"${i.name}" será removido da mochila.`,
      confirmText: 'Remover',
      danger: true,
    });
    if (!ok) return;
    this.bagItems.update(list => list.filter(i => i.id !== id));
    this.debounceSave();
  }

  // ── Persist ──────────────────────────────────────────────────
  debounceSave(): void {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.persistState(), 800);
  }

  persistState(): void {
    const c = this.character();
    if (!c) return;
    this.saving.set(true);
    this.characterService.updateCharacterState(c.id, {
      current_hp:   this.currentHp(),
      current_mp:   this.currentMp(),
      money_gold:   this.moneyGold(),
      money_silver: this.moneySilver(),
      money_copper: this.moneyCopper(),
      weapons:      this.weapons(),
      equipment:    this.bagItems(),
      spells:       this.spells(),
      powers:       this.powers(),
    }).subscribe({
      next:  () => this.saving.set(false),
      error: () => this.saving.set(false),
    });
  }
}
