import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  CharacterService,
  CreationOptions,
  OriginFeature,
  Race,
  CharacterClass,
  ClassPower,
  ClassSpell,
  AttributeModifiers,
} from '../../../services/character.service';
import { HttpErrorResponse } from '@angular/common/http';
import { IconComponent } from '../../../components/icon/icon';
import { ToastService } from '../../../services/toast.service';

type Step = 'identity' | 'attributes' | 'race' | 'class' | 'origin' | 'powers' | 'spells' | 'details' | 'review';

const ALL_STEPS: { key: Step; title: string }[] = [
  { key: 'identity',   title: 'Identidade' },
  { key: 'attributes', title: 'Atributos' },
  { key: 'race',       title: 'Raça' },
  { key: 'class',      title: 'Classe' },
  { key: 'origin',     title: 'Origem' },
  { key: 'powers',     title: 'Poderes' },
  { key: 'spells',     title: 'Magias' },
  { key: 'details',    title: 'Detalhes' },
  { key: 'review',     title: 'Revisar' },
];

type AttrKey = 'strength' | 'dexterity' | 'constitution' | 'intelligence' | 'wisdom' | 'charisma';

@Component({
  selector: 'app-character-form',
  imports: [ReactiveFormsModule, RouterLink, IconComponent],
  templateUrl: './character-form.html',
  styleUrl: './character-form.css',
})
export class CharacterFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private characterService = inject(CharacterService);
  private router = inject(Router);
  private toast = inject(ToastService);

  stepIndex = signal(0);

  /** Steps filtrados dinamicamente: "spells" só aparece se a classe for conjuradora. */
  steps = computed(() => {
    const cls = this.selectedClass;
    return ALL_STEPS.filter(s => s.key !== 'spells' || (cls?.is_spellcaster ?? false));
  });

  currentStep = computed(() => this.steps()[this.stepIndex()]);

  options = signal<CreationOptions | null>(null);
  loading = signal(true);
  submitting = signal(false);
  error = signal('');

  selectedOriginFeatures = signal<OriginFeature[]>([]);
  selectedBenefits = signal<string[]>([]);
  selectedPowers    = signal<string[]>([]);
  selectedSpells    = signal<string[]>([]);

  form = this.fb.nonNullable.group({
    name:             ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    level:            [1, [Validators.required, Validators.min(1), Validators.max(20)]],
    attribute_method: ['point_buy' as 'point_buy' | 'rolled', Validators.required],
    strength:         [0, [Validators.required, Validators.min(-2), Validators.max(4)]],
    dexterity:        [0, [Validators.required, Validators.min(-2), Validators.max(4)]],
    constitution:     [0, [Validators.required, Validators.min(-2), Validators.max(4)]],
    intelligence:     [0, [Validators.required, Validators.min(-2), Validators.max(4)]],
    wisdom:           [0, [Validators.required, Validators.min(-2), Validators.max(4)]],
    charisma:         [0, [Validators.required, Validators.min(-2), Validators.max(4)]],
    race_id:          [0, [Validators.required, Validators.min(1)]],
    class_id:         [0, [Validators.required, Validators.min(1)]],
    origin_id:        [0, [Validators.required, Validators.min(1)]],
    deity:            [''],
    concept:          [''],
  });

  private costMap: Record<number, number> = { [-2]: -2, [-1]: -1, 0: 0, 1: 1, 2: 2, 3: 4, 4: 7 };

  readonly MIN_ATTR = -2;

  readonly attrLabels: { key: AttrKey; label: string; abbr: string }[] = [
    { key: 'strength',     label: 'Força',         abbr: 'For' },
    { key: 'dexterity',    label: 'Destreza',       abbr: 'Des' },
    { key: 'constitution', label: 'Constituição',   abbr: 'Con' },
    { key: 'intelligence', label: 'Inteligência',   abbr: 'Int' },
    { key: 'wisdom',       label: 'Sabedoria',      abbr: 'Sab' },
    { key: 'charisma',     label: 'Carisma',        abbr: 'Car' },
  ];

  ngOnInit(): void {
    this.characterService.getCreationOptions().subscribe({
      next: (opts) => {
        this.options.set(opts);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Erro ao carregar opções de criação.');
        this.loading.set(false);
      },
    });

  }

  // ── Atributos ────────────────────────────────────────────────────────────────

  /** Mínimo de atributo por método: point_buy = -1, rolled = -2. */
  get minAttr(): number {
    return this.form.controls.attribute_method.value === 'rolled' ? -2 : -1;
  }

  /** Máximo de atributo por método: point_buy = 4, rolled = 5. */
  get maxAttr(): number {
    return this.form.controls.attribute_method.value === 'rolled' ? 5 : 4;
  }

  increment(key: AttrKey): void {
    const ctrl = this.form.controls[key];
    if (ctrl.value < this.maxAttr) ctrl.setValue(ctrl.value + 1);
  }

  decrement(key: AttrKey): void {
    const ctrl = this.form.controls[key];
    if (ctrl.value > this.minAttr) ctrl.setValue(ctrl.value - 1);
  }

  canIncrement(key: AttrKey): boolean {
    return this.form.controls[key].value < this.maxAttr;
  }

  canDecrement(key: AttrKey): boolean {
    return this.form.controls[key].value > this.minAttr;
  }

  attrCost(key: AttrKey): number {
    return this.costMap[this.form.controls[key].value] ?? 0;
  }

  get pointBuyCost(): number {
    const f = this.form.getRawValue();
    const attrs = [f.strength, f.dexterity, f.constitution, f.intelligence, f.wisdom, f.charisma];
    return attrs.reduce((sum, v) => sum + (this.costMap[v] ?? 0), 0);
  }

  get rolledSum(): number {
    const f = this.form.getRawValue();
    return f.strength + f.dexterity + f.constitution + f.intelligence + f.wisdom + f.charisma;
  }

  /**
   * Rola 4d6 e descarta o menor dado → soma os 3 restantes → converte para
   * modificador T20 (floor((raw-10)/2), limitado a -2..+4).
   */
  private rollSingleAttr(): number {
    const dice = Array.from({ length: 4 }, () => Math.floor(Math.random() * 6) + 1);
    dice.sort((a, b) => a - b);
    const raw = dice.slice(1).reduce((a, b) => a + b, 0); // descarta o menor
    return Math.max(-2, Math.min(5, Math.floor((raw - 10) / 2)));
  }

  /** Rola todos os 6 atributos (reenrola se a soma < 6, conforme regra T20). */
  rollAttributes(): void {
    const ATTR_KEYS: AttrKey[] = [
      'strength', 'dexterity', 'constitution',
      'intelligence', 'wisdom', 'charisma',
    ];
    let values: number[];
    let attempts = 0;
    do {
      values = ATTR_KEYS.map(() => this.rollSingleAttr());
      attempts++;
    } while (values.reduce((a, b) => a + b, 0) < 6 && attempts < 200);

    ATTR_KEYS.forEach((key, i) => this.form.controls[key].setValue(values[i]));
  }

  // ── Raça ─────────────────────────────────────────────────────────────────────

  get selectedRace(): Race | null {
    return this.options()?.races.find(r => r.id === +this.form.controls.race_id.value) ?? null;
  }

  /** Retorna o modificador racial de um atributo (apenas `fixed`). */
  getRacialModifier(key: AttrKey): number {
    return this.selectedRace?.attribute_modifiers?.fixed?.[key] ?? 0;
  }

  /** Texto formatado dos modificadores de atributo para exibir no card da raça. */
  getRaceModsText(race: Race): string {
    const mods: AttributeModifiers | null = race.attribute_modifiers;
    if (!mods) return '—';

    const parts: string[] = [];

    // Sub-raças (ex: Suraggel)
    if (mods.subtypes) {
      return Object.entries(mods.subtypes)
        .map(([sub, fixed]) => {
          const fixedStr = Object.entries(fixed)
            .map(([k, v]) => `${v >= 0 ? '+' : ''}${v} ${this.abbr(k)}`)
            .join(', ');
          return `${sub.charAt(0).toUpperCase() + sub.slice(1)}: ${fixedStr}`;
        })
        .join(' | ');
    }

    // Modificadores flexíveis
    if (mods.flexible) {
      const excl = mods.flexible.exclude.length
        ? ` (exceto ${mods.flexible.exclude.map(k => this.abbr(k)).join('/')})`
        : '';
      parts.push(`+${mods.flexible.value} em ${mods.flexible.count} atributos${excl}`);
    }

    // Modificadores fixos
    if (mods.fixed) {
      Object.entries(mods.fixed).forEach(([k, v]) => {
        parts.push(`${v >= 0 ? '+' : ''}${v} ${this.abbr(k)}`);
      });
    }

    return parts.length ? parts.join(', ') : '—';
  }

  private abbr(attrKey: string): string {
    const map: Record<string, string> = {
      strength: 'For', dexterity: 'Des', constitution: 'Con',
      intelligence: 'Int', wisdom: 'Sab', charisma: 'Car',
    };
    return map[attrKey] ?? attrKey;
  }

  // ── Classe ───────────────────────────────────────────────────────────────────

  get selectedClass(): CharacterClass | null {
    return this.options()?.classes.find(c => c.id === +this.form.controls.class_id.value) ?? null;
  }

  onClassChange(): void {
    this.selectedPowers.set([]);
    this.selectedSpells.set([]);
  }

  /** PV final levando em conta modificador racial de Con (igual ao backend). */
  get previewHp(): number {
    const cls   = this.selectedClass;
    const level = this.form.controls.level.value;
    const con   = this.form.controls.constitution.value + this.getRacialModifier('constitution');
    if (!cls) return 0;
    return Math.max(1, (cls.hp_per_level + con) * level);
  }

  get previewMp(): number {
    const cls   = this.selectedClass;
    const level = this.form.controls.level.value;
    if (!cls) return 0;
    return Math.max(0, cls.mp_per_level * level);
  }

  get previewDefense(): number {
    return 10 + this.form.controls.dexterity.value + this.getRacialModifier('dexterity');
  }

  /** Valor final de um atributo (base + modificador racial). */
  getFinal(key: AttrKey): number {
    return this.form.controls[key].value + this.getRacialModifier(key);
  }

  // ── Origem ───────────────────────────────────────────────────────────────────

  get selectableBenefits(): OriginFeature[] {
    return this.selectedOriginFeatures().filter(
      (f) => f.category === 'skill' || f.category === 'power'
    );
  }

  onOriginChange(): void {
    const originId = this.form.controls.origin_id.value;
    const origin = this.options()?.origins.find((o) => o.id === +originId);
    this.selectedOriginFeatures.set(origin?.origin_features ?? []);
    this.selectedBenefits.set([]);
  }

  toggleBenefit(name: string): void {
    this.selectedBenefits.update((current) => {
      if (current.includes(name)) return current.filter((b) => b !== name);
      if (current.length >= 2) return current;
      return [...current, name];
    });
  }

  isBenefitSelected(name: string): boolean {
    return this.selectedBenefits().includes(name);
  }

  // ── Poderes ──────────────────────────────────────────────────────────────────

  get availablePowers(): ClassPower[] {
    return this.selectedClass?.available_powers ?? [];
  }

  get powersAtCreation(): number {
    return this.selectedClass?.powers_at_creation ?? 2;
  }

  togglePower(name: string): void {
    this.selectedPowers.update(current => {
      if (current.includes(name)) return current.filter(p => p !== name);
      if (current.length >= this.powersAtCreation) return current;
      return [...current, name];
    });
  }

  isPowerSelected(name: string): boolean {
    return this.selectedPowers().includes(name);
  }

  // ── Magias ───────────────────────────────────────────────────────────────────

  get availableSpells(): ClassSpell[] {
    return this.selectedClass?.available_spells ?? [];
  }

  get initialSpells(): number {
    return this.selectedClass?.initial_spells ?? 0;
  }

  toggleSpell(name: string): void {
    this.selectedSpells.update(current => {
      if (current.includes(name)) return current.filter(s => s !== name);
      if (current.length >= this.initialSpells) return current;
      return [...current, name];
    });
  }

  isSpellSelected(name: string): boolean {
    return this.selectedSpells().includes(name);
  }

  // ── Navegação ────────────────────────────────────────────────────────────────

  next(): void {
    if (this.stepIndex() < this.steps().length - 1) this.stepIndex.update(i => i + 1);
  }

  prev(): void {
    if (this.stepIndex() > 0) this.stepIndex.update(i => i - 1);
  }

  canProceed(): boolean {
    const step = this.currentStep().key;
    const f = this.form.controls;
    if (step === 'identity')   return f.name.valid && f.level.valid;
    if (step === 'attributes') return f.attribute_method.valid;
    if (step === 'race')       return f.race_id.value > 0;
    if (step === 'class')      return f.class_id.value > 0;
    if (step === 'origin')     return f.origin_id.value > 0;
    if (step === 'powers')     return this.selectedPowers().length === this.powersAtCreation;
    if (step === 'spells')     return this.selectedSpells().length === this.initialSpells;
    return true;
  }

  /** Toggle de "Avançado" no step 1 — controla a visibilidade do campo Nível. */
  showAdvanced = signal(false);

  // ── Submissão ────────────────────────────────────────────────────────────────

  submit(): void {
    if (this.form.invalid) return;
    this.submitting.set(true);
    this.error.set('');

    this.characterService.createCharacter({
      ...this.form.getRawValue(),
      origin_benefits: this.selectedBenefits(),
      powers: this.selectedPowers(),
      spells: this.selectedSpells(),
    }).subscribe({
      next: () => {
        const name = this.form.controls.name.value;
        this.toast.success(`Personagem "${name}" criado!`);
        this.router.navigate(['/personagens']);
      },
      error: (err: HttpErrorResponse) => {
        if (err.status === 422 && err.error?.errors) {
          this.error.set(Object.values(err.error.errors).flat().join(' '));
        } else if (err.error?.message) {
          this.error.set(err.error.message);
        } else {
          this.error.set('Erro ao criar personagem. Verifique os dados e tente novamente.');
        }
        this.submitting.set(false);
        this.stepIndex.set(0);
      },
    });
  }

  // ── Helpers de exibição ──────────────────────────────────────────────────────

  getSelectedRaceName(): string {
    return this.selectedRace?.name ?? '—';
  }

  getSelectedClassName(): string {
    return this.selectedClass?.name ?? '—';
  }

  getSelectedOriginName(): string {
    return this.options()?.origins.find((o) => o.id === this.form.controls.origin_id.value)?.name ?? '—';
  }

  formatMod(value: number): string {
    return (value >= 0 ? '+' : '') + value;
  }
}
