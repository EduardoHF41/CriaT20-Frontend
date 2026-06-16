import { Component, OnInit, OnDestroy, input, signal, inject, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TitleCasePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  CharacterService,
  CharacterDetail,
  ClassPower,
  ClassSpell,
  LevelUpPreview,
  Weapon,
  Spell,
  Power,
  BagItem,
  ComputedSkill,
  CatalogPower,
  PrereqCheck,
  CatalogWeapon,
  CatalogItem,
  CatalogSpell,
} from '../../../services/character.service';
import { DiceService, DiceRollResult } from '../../../services/dice.service';
import { ImageUploadService } from '../../../services/image-upload.service';
import { ConfirmService } from '../../../services/confirm.service';
import { ToastService } from '../../../services/toast.service';
import { IconComponent } from '../../../components/icon/icon';
import { ThemeToggleComponent } from '../../../components/theme-toggle/theme-toggle';

// ── Types ─────────────────────────────────────────────────────────────────────

type Tab = 'combate' | 'dados' | 'atributos' | 'magias' | 'poderes' | 'mochila';
type LevelUpStep = 'loading' | 'summary' | 'power' | 'attr' | 'skill' | 'spell' | 'confirm';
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
  imports: [ReactiveFormsModule, RouterLink, IconComponent, TitleCasePipe, ThemeToggleComponent],
  templateUrl: './character-detail.html',
  styleUrl: './character-detail.css',
})
export class CharacterDetailComponent implements OnInit, OnDestroy {
  private characterService = inject(CharacterService);
  readonly diceService     = inject(DiceService);
  readonly uploadService   = inject(ImageUploadService);
  private fb               = inject(FormBuilder);
  private confirmService   = inject(ConfirmService);
  private toast            = inject(ToastService);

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
  readonly Math = Math;
  readonly DICE_TYPES = [4, 6, 8, 10, 12, 20];

  // ── Computed ─────────────────────────────────────────────────
  topAttrs = computed<AttrKey[]>(() => {
    const c = this.character();
    if (!c) return [];
    const attrs: [AttrKey, number][] = [
      ['strength', c.strength],
      ['dexterity', c.dexterity],
      ['constitution', c.constitution],
      ['intelligence', c.intelligence],
      ['wisdom', c.wisdom],
      ['charisma', c.charisma],
    ];
    return attrs.sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
  });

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

  // ── Level-up modal ──────────────────────────────────────────
  showLevelUp    = signal(false);
  luPreview      = signal<LevelUpPreview | null>(null);
  luStep         = signal<LevelUpStep>('loading');
  luLoadError    = signal('');
  luSubmitting   = signal(false);

  // choices
  luPower     = signal<string | null>(null);
  luAttrPrimary   = signal<string>('strength');
  luAttrSecondary = signal<string | null>(null);
  luAttrSplit     = signal(false);  // true = +1/+1 instead of +2
  luSkill     = signal<string | null>(null);
  luSpell     = signal<string | null>(null);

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

  /** Rola uma perícia já calculada pelo backend (½ nível + mod + treino − penalidades). */
  rollComputedSkill(sk: ComputedSkill): void {
    if (!sk.usable || sk.total == null) return;
    this.rollAndGo(`Perícia: ${sk.skill}`, [{ sides: 20, count: 1 }], sk.total);
  }

  /** Abreviação do atributo-chave a partir da chave em inglês (strength → FOR). */
  attrAbbr(key: string): string {
    return ATTR_META[key as AttrKey]?.abbr ?? key.slice(0, 3).toUpperCase();
  }

  // ── Exportação PDF ───────────────────────────────────────────
  readonly exportingPdf = signal(false);

  exportPdf(): void {
    const c = this.character();
    if (!c || this.exportingPdf()) return;

    this.exportingPdf.set(true);
    this.characterService.getCharacterPdf(c.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ficha-${c.name}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        this.exportingPdf.set(false);
      },
      error: () => this.exportingPdf.set(false),
    });
  }

  rollAttr(key: AttrKey): void {
    this.rollAndGo(ATTR_META[key].label, [{ sides: 20, count: 1 }], this.getAttrVal(key));
  }

  // ── Catálogo de armas/itens (autopreenchimento) ──────────────
  readonly weaponCatalog = signal<CatalogWeapon[]>([]);
  readonly itemCatalog   = signal<CatalogItem[]>([]);
  private pendingWeaponCat: CatalogWeapon | null = null;
  private pendingItemCat: CatalogItem | null = null;

  loadWeaponCatalog(): void {
    if (this.weaponCatalog().length === 0) {
      this.characterService.getWeaponsCatalog().subscribe(w => this.weaponCatalog.set(w));
    }
  }

  loadItemCatalog(): void {
    if (this.itemCatalog().length === 0) {
      this.characterService.getItemsCatalog().subscribe(i => this.itemCatalog.set(i));
    }
  }

  onSelectWeaponCatalog(id: number): void {
    const w = this.weaponCatalog().find(x => x.id === +id) ?? null;
    this.pendingWeaponCat = w;
    if (!w) return;
    const crit = `${w.threat_range >= 20 ? '20' : w.threat_range + '-20'}/×${w.crit_multiplier}`;
    this.weaponForm.patchValue({
      name: w.name,
      type: w.category === 'ranged' ? 'ranged' : 'melee',
      damage_dice: w.damage_dice,
      critical: crit,
    });
  }

  onSelectItemCatalog(id: number): void {
    const it = this.itemCatalog().find(x => x.id === +id) ?? null;
    this.pendingItemCat = it;
    if (!it) return;
    this.itemForm.patchValue({ name: it.name, weight: it.spaces, description: it.description ?? '' });
  }

  // ── Weapons ──────────────────────────────────────────────────
  addWeapon(): void {
    if (this.weaponForm.invalid) return;
    const v = this.weaponForm.getRawValue();
    const cat = this.pendingWeaponCat;
    const extra: Record<string, any> = cat ? {
      catalog_id: cat.id,
      category: cat.category,
      damage_type: cat.damage_type,
      threat_range: cat.threat_range,
      crit_multiplier: cat.crit_multiplier,
      attack_attribute: cat.attack_attribute,
      add_strength_damage: cat.add_strength_damage,
      two_handed: cat.two_handed,
    } : {};
    this.weapons.update(list => [...list, { id: crypto.randomUUID(), ...v, ...extra } as Weapon]);
    this.pendingWeaponCat = null;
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

  // ── Catálogo de magias (autopreenchimento + cast oficial) ────
  readonly spellCatalog = signal<CatalogSpell[]>([]);
  private pendingSpellCat: CatalogSpell | null = null;
  readonly castEnhancements = signal<number[]>([]);

  loadSpellCatalog(): void {
    if (this.spellCatalog().length === 0) {
      const trad = this.character()?.character_class?.magic_tradition ?? undefined;
      this.characterService.getSpellsCatalog(trad ? { tradition: trad } : undefined)
        .subscribe(s => this.spellCatalog.set(s));
    }
  }

  onSelectSpellCatalog(id: number): void {
    const s = this.spellCatalog().find(x => x.id === +id) ?? null;
    this.pendingSpellCat = s;
    if (!s) return;
    this.spellForm.patchValue({
      name: s.name, mp_cost: s.mp_cost, description: s.description,
      effect_type: 'utility', damage_dice: '', damage_bonus: 0,
    });
  }

  // ── Spells ───────────────────────────────────────────────────
  addSpell(): void {
    if (this.spellForm.invalid) return;
    const v = this.spellForm.getRawValue();
    const cat = this.pendingSpellCat;
    const extra: Record<string, any> = cat ? {
      spell_id: cat.id, school: cat.school, circle: cat.circle, tradition: cat.tradition,
      execution: cat.execution, range: cat.range, target_area: cat.target_area,
      duration: cat.duration, resistance: cat.resistance, enhancements: cat.enhancements,
    } : {};
    this.spells.update(list => [...list, { id: crypto.randomUUID(), ...v, ...extra } as Spell]);
    this.pendingSpellCat = null;
    this.spellForm.reset({ effect_type: 'damage', mp_cost: 1, damage_bonus: 0, damage_dice: '', description: '' });
    this.showAddSpell.set(false);
    this.debounceSave();
  }

  /** Abre o modal de conjuração, zerando os aprimoramentos selecionados. */
  openSpell(spell: Spell): void {
    this.castEnhancements.set([]);
    this.activeSpell.set(spell);
  }

  toggleEnhancement(i: number): void {
    this.castEnhancements.update(list => list.includes(i) ? list.filter(x => x !== i) : [...list, i]);
  }

  /** Custo total da conjuração: base + aprimoramentos selecionados. */
  spellTotalCost(spell: Spell): number {
    const enh = spell.enhancements ?? [];
    const extra = this.castEnhancements().reduce((sum, i) => sum + (enh[i]?.cost ?? 0), 0);
    return spell.mp_cost + extra;
  }

  /** Confirma a conjuração: usa o endpoint oficial quando há vínculo ao catálogo. */
  onCastConfirm(spell: Spell): void {
    if (spell.spell_id) {
      this.castOfficial(spell);
    } else {
      this.castSpell(spell);
    }
  }

  private castOfficial(spell: Spell): void {
    this.characterService.cast(+this.id(), spell.spell_id!, this.castEnhancements()).subscribe({
      next: (res) => {
        this.currentMp.set(res?.result?.current_mp ?? this.currentMp());
        if (res?.character) this.character.set(res.character);
        this.activeSpell.set(null);
        this.toast.success(`${spell.name} conjurada (−${res?.cost?.total ?? spell.mp_cost} PM).`);
        if (spell.damage_dice) {
          const m = spell.damage_dice.match(/^(\d+)d(\d+)$/);
          if (m) this.rollAndGo(`Magia: ${spell.name}`, [{ sides: +m[2], count: +m[1] }], spell.damage_bonus ?? 0);
        }
      },
      error: (e) => this.toast.error(e?.error?.errors?.mp?.[0] ?? 'Não foi possível conjurar.'),
    });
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
    if (this.currentMp() < spell.mp_cost) {
      this.toast.error(`PM insuficiente: a magia custa ${spell.mp_cost} PM, você tem ${this.currentMp()}.`);
      return;
    }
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

  // ── Catálogo de poderes (pré-requisitos + notas) ─────────────
  readonly powerCatalog    = signal<CatalogPower[]>([]);
  readonly showPowerCatalog = signal(false);
  readonly catalogPowerId  = signal<number | null>(null);
  readonly prereqCheck     = signal<PrereqCheck | null>(null);
  readonly addingPower     = signal(false);
  readonly catalogNotes    = this.fb.nonNullable.control('');

  racialPowers() { return this.character()?.racial_powers ?? []; }

  togglePowerCatalog(): void {
    this.showPowerCatalog.update(v => !v);
    if (this.showPowerCatalog() && this.powerCatalog().length === 0) {
      this.characterService.getPowersCatalog().subscribe(ps =>
        this.powerCatalog.set(ps.filter(p => p.type !== 'racial')));
    }
  }

  onSelectCatalogPower(id: number): void {
    this.catalogPowerId.set(id || null);
    this.prereqCheck.set(null);
    if (!id) return;
    this.characterService.checkPowerPrereq(+this.id(), +id)
      .subscribe(r => this.prereqCheck.set(r));
  }

  addCatalogPower(): void {
    const id = this.catalogPowerId();
    if (!id || this.addingPower()) return;
    this.addingPower.set(true);
    const notes = this.catalogNotes.value.trim();
    this.characterService.addPower(+this.id(), id, notes || undefined).subscribe({
      next: (c) => {
        this.character.set(c);
        this.powers.set(Array.isArray(c.powers) ? c.powers as Power[] : []);
        this.catalogPowerId.set(null);
        this.prereqCheck.set(null);
        this.catalogNotes.reset();
        this.showPowerCatalog.set(false);
        this.addingPower.set(false);
        this.toast.success('Poder adicionado à ficha.');
      },
      error: (e) => {
        this.addingPower.set(false);
        this.toast.error(e?.error?.errors?.power?.[0] ?? 'Não foi possível adicionar o poder.');
      },
    });
  }

  // ── Bag ──────────────────────────────────────────────────────
  addItem(): void {
    if (this.itemForm.invalid) return;
    const v = this.itemForm.getRawValue();
    const cat = this.pendingItemCat;
    const extra: Record<string, any> = cat
      ? { item_id: cat.id, type: cat.type, subtype: cat.subtype, spaces: cat.spaces, price: cat.price }
      : {};
    this.bagItems.update(list => [...list, { id: crypto.randomUUID(), ...v, ...extra } as BagItem]);
    this.pendingItemCat = null;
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

  // ── Level-up ─────────────────────────────────────────────────
  openLevelUp(): void {
    this.showLevelUp.set(true);
    this.luStep.set('loading');
    this.luLoadError.set('');
    this.luPreview.set(null);
    // reset choices
    this.luPower.set(null);
    this.luAttrPrimary.set('strength');
    this.luAttrSecondary.set(null);
    this.luAttrSplit.set(false);
    this.luSkill.set(null);
    this.luSpell.set(null);

    this.characterService.getLevelUpPreview(+this.id()).subscribe({
      next: (preview) => {
        this.luPreview.set(preview);
        this.luStep.set('summary');
      },
      error: (err) => {
        const msg = err.error?.errors?.level?.[0]
          ?? err.error?.message
          ?? 'Erro ao carregar opções de nível.';
        this.luLoadError.set(msg);
        this.luStep.set('loading');
      },
    });
  }

  closeLevelUp(): void {
    this.showLevelUp.set(false);
  }

  luNextStep(): void {
    const preview = this.luPreview();
    if (!preview) return;
    const current = this.luStep();

    const steps: LevelUpStep[] = this.buildLevelUpSteps(preview);
    const idx = steps.indexOf(current);
    if (idx < steps.length - 1) {
      this.luStep.set(steps[idx + 1]);
    }
  }

  luPrevStep(): void {
    const preview = this.luPreview();
    if (!preview) return;
    const current = this.luStep();

    const steps: LevelUpStep[] = this.buildLevelUpSteps(preview);
    const idx = steps.indexOf(current);
    if (idx > 0) {
      this.luStep.set(steps[idx - 1]);
    }
  }

  private buildLevelUpSteps(preview: LevelUpPreview): LevelUpStep[] {
    const steps: LevelUpStep[] = ['summary'];
    if (preview.available_powers.length > 0) steps.push('power');
    if (preview.needs_attr_boost) steps.push('attr');
    steps.push('skill');
    if (preview.is_spellcaster && preview.available_spells.length > 0) steps.push('spell');
    steps.push('confirm');
    return steps;
  }

  get luIsLastStep(): boolean {
    const preview = this.luPreview();
    if (!preview) return false;
    const steps = this.buildLevelUpSteps(preview);
    return this.luStep() === steps[steps.length - 1];
  }

  get luIsFirstStep(): boolean {
    return this.luStep() === 'summary';
  }

  get luStepIndex(): number {
    const preview = this.luPreview();
    if (!preview) return 0;
    return this.buildLevelUpSteps(preview).indexOf(this.luStep());
  }

  get luStepCount(): number {
    const preview = this.luPreview();
    if (!preview) return 0;
    return this.buildLevelUpSteps(preview).length;
  }

  submitLevelUp(): void {
    const preview = this.luPreview();
    if (!preview || this.luSubmitting()) return;

    this.luSubmitting.set(true);

    const payload: { power?: string | null; attribute_boost?: { primary: string; secondary?: string | null } | null; new_skill?: string | null; new_spell?: string | null } = {};

    if (this.luPower()) payload.power = this.luPower();

    if (preview.needs_attr_boost) {
      payload.attribute_boost = {
        primary:   this.luAttrPrimary(),
        secondary: this.luAttrSplit() ? (this.luAttrSecondary() || null) : null,
      };
    }

    if (this.luSkill()) payload.new_skill = this.luSkill();
    if (this.luSpell()) payload.new_spell = this.luSpell();

    this.characterService.levelUp(+this.id(), payload).subscribe({
      next: (updated) => {
        // Sync character and mutable state
        this.character.set(updated);
        this.currentHp.set(updated.current_hp ?? updated.max_hp);
        this.currentMp.set(updated.current_mp ?? updated.max_mp);
        this.powers.set(Array.isArray(updated.powers) ? updated.powers as Power[] : []);
        this.spells.set(Array.isArray(updated.spells) ? updated.spells as Spell[] : []);

        this.luSubmitting.set(false);
        this.showLevelUp.set(false);
      },
      error: (err) => {
        this.luSubmitting.set(false);
        const errors = err.error?.errors ?? {};
        const first  = Object.values(errors).flat().join(' ') || err.error?.message || 'Erro ao subir de nível.';
        alert(first);
      },
    });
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
