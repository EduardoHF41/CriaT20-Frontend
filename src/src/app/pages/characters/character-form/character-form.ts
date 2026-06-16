import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TitleCasePipe } from '@angular/common';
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
import { ThemeToggleComponent } from '../../../components/theme-toggle/theme-toggle';
import { ToastService } from '../../../services/toast.service';

type Step = 'identity' | 'attributes' | 'race' | 'class' | 'origin' | 'powers' | 'skills' | 'spells' | 'details' | 'review';

const ALL_STEPS: { key: Step; title: string }[] = [
  { key: 'identity',   title: 'Identidade' },
  { key: 'attributes', title: 'Atributos' },
  { key: 'race',       title: 'Raça' },
  { key: 'class',      title: 'Classe' },
  { key: 'origin',     title: 'Origem' },
  { key: 'powers',     title: 'Poderes' },
  { key: 'skills',     title: 'Perícias' },
  { key: 'spells',     title: 'Magias' },
  { key: 'details',    title: 'Detalhes' },
  { key: 'review',     title: 'Revisar' },
];

/** Catálogo completo de perícias T20. */
const ALL_SKILLS: string[] = [
  'Acrobacia', 'Adestramento', 'Atletismo', 'Atuação', 'Cavalgar',
  'Conhecimento', 'Cura', 'Diplomacia', 'Enganação', 'Fortitude',
  'Furtividade', 'Iniciativa', 'Intimidação', 'Intuição', 'Investigação',
  'Jogatina', 'Ladragem', 'Luta', 'Misticismo', 'Nobreza',
  'Obediência', 'Ofício', 'Percepção', 'Pilotagem', 'Pontaria',
  'Reflexos', 'Religião', 'Sobrevivência', 'Vontade',
];

/** Atributo-chave e descrição de cada perícia T20. */
const SKILL_INFO: Record<string, { attr: string; desc: string }> = {
  'Acrobacia':    { attr: 'Des', desc: 'Equilíbrio, cambalhotas, quedas controladas e movimentos acrobáticos em geral.' },
  'Adestramento': { attr: 'Car', desc: 'Treinar animais, acalmar criaturas e fazê-las obedecer a comandos.' },
  'Atletismo':    { attr: 'For', desc: 'Escalar superfícies, nadar em correntezas e correr longas distâncias.' },
  'Atuação':      { attr: 'Car', desc: 'Cantar, tocar instrumentos, dançar e encenar para entreter ou disfarçar.' },
  'Cavalgar':     { attr: 'Des', desc: 'Montar e controlar montarias em combate ou terrenos difíceis.' },
  'Conhecimento': { attr: 'Int', desc: 'Saber sobre história, geografia, ciências, política e fatos do mundo.' },
  'Cura':         { attr: 'Sab', desc: 'Tratar ferimentos, estabilizar moribundos e combater doenças e venenos.' },
  'Diplomacia':   { attr: 'Car', desc: 'Persuadir, negociar e melhorar a atitude de NPCs através do diálogo.' },
  'Enganação':    { attr: 'Car', desc: 'Mentir, criar disfarces, falsificar documentos e iludir adversários.' },
  'Fortitude':    { attr: 'Con', desc: 'Resistir a venenos, doenças, privações físicas e efeitos corporais.' },
  'Furtividade':  { attr: 'Des', desc: 'Mover-se em silêncio, esconder-se e passar despercebido por inimigos.' },
  'Iniciativa':   { attr: 'Des', desc: 'Reagir rapidamente no início do combate e agir antes dos adversários.' },
  'Intimidação':  { attr: 'Car', desc: 'Assustar, coagir e desorientar inimigos através de ameaças e presença.' },
  'Intuição':     { attr: 'Sab', desc: 'Detectar mentiras, pressentir intenções ocultas e ler a linguagem corporal.' },
  'Investigação': { attr: 'Int', desc: 'Examinar cenas de crime, encontrar pistas escondidas e resolver mistérios.' },
  'Jogatina':     { attr: 'Car', desc: 'Jogos de azar, apostas, blefe em mesas e detectar trapaças alheias.' },
  'Ladragem':     { attr: 'Des', desc: 'Abrir fechaduras sem chave, desarmar armadilhas e fazer prestidigitação.' },
  'Luta':         { attr: 'For', desc: 'Atacar com armas corpo a corpo: espadas, machados, lanças e punhos.' },
  'Misticismo':   { attr: 'Int', desc: 'Conhecimento sobre magia, criaturas arcanas, planos e itens mágicos.' },
  'Nobreza':      { attr: 'Int', desc: 'Etiqueta, heráldica, genealogia, política nobre e costumes da corte.' },
  'Obediência':   { attr: 'Sab', desc: 'Devoção à divindade para receber bênçãos divinas e canalizações sagradas.' },
  'Ofício':       { attr: 'Int', desc: 'Criar, avaliar e vender produtos artesanais de um ofício específico.' },
  'Percepção':    { attr: 'Sab', desc: 'Notar detalhes do ambiente, detectar perigos e sentir presenças ocultas.' },
  'Pilotagem':    { attr: 'Des', desc: 'Controlar veículos, embarcações e montarias mecânicas ou exóticas.' },
  'Pontaria':     { attr: 'Des', desc: 'Atacar com armas de distância: arcos, bestas, fundas e armas de arremesso.' },
  'Reflexos':     { attr: 'Des', desc: 'Esquivar de explosões, feitiços em área e efeitos que exigem agilidade.' },
  'Religião':     { attr: 'Sab', desc: 'Conhecimento sobre deuses, rituais sagrados, planos divinos e mortos-vivos.' },
  'Sobrevivência':{ attr: 'Sab', desc: 'Rastrear criaturas, caçar, se orientar na natureza e construir abrigos.' },
  'Vontade':      { attr: 'Sab', desc: 'Resistir a encantamentos, ilusões, medo, possessão e efeitos mentais.' },
};

type AttrKey = 'strength' | 'dexterity' | 'constitution' | 'intelligence' | 'wisdom' | 'charisma';

@Component({
  selector: 'app-character-form',
  imports: [ReactiveFormsModule, RouterLink, IconComponent, TitleCasePipe, ThemeToggleComponent],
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
    const cls = this.selectedClassSig();
    return ALL_STEPS.filter(s => s.key !== 'spells' || (cls?.is_spellcaster ?? false));
  });

  currentStep = computed(() => this.steps()[this.stepIndex()]);

  options = signal<CreationOptions | null>(null);
  loading = signal(true);
  submitting = signal(false);
  error = signal('');

  /** Sinal reativo da classe selecionada — atualizado em onClassChange() e no init. */
  selectedClassSig = signal<CharacterClass | null>(null);

  /** Controla a visibilidade do modal de bônus racial flexível. */
  showFlexModal    = signal(false);
  /** Controla a visibilidade do modal de escolha de sub-raça (ex: Suraggel). */
  showSubtypeModal = signal(false);
  /** Sub-raça escolhida pelo jogador (ex: "aggelus" ou "sulfure"). */
  selectedSubtype  = signal<string | null>(null);

  selectedOriginFeatures = signal<OriginFeature[]>([]);
  selectedBenefits   = signal<string[]>([]);
  selectedPowers     = signal<string[]>([]);
  selectedSpells     = signal<string[]>([]);
  /** Atributos escolhidos pelo jogador para receber o bônus racial flexível (ex: Humano +1 em 3). */
  flexibleChoices    = signal<string[]>([]);
  /** Escolas de magia escolhidas (Arcanista/Bardo/Druida escolhem N escolas). */
  selectedSpellSchools = signal<string[]>([]);
  /** Perícias livres escolhidas pelo jogador no catálogo geral. */
  selectedFreeSkills = signal<string[]>([]);
  /** Uma escolha por or-group (key = índice do grupo). */
  selectedOrChoices  = signal<Record<number, string>>({});
  /** Perícia em hover para exibir descrição no painel lateral. */
  hoveredSkill = signal<string | null>(null);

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
    // Mantém selectedClassSig em sincronia com o form control class_id
    this.form.controls.class_id.valueChanges.subscribe(id => {
      const cls = this.options()?.classes.find(c => c.id === +id) ?? null;
      this.selectedClassSig.set(cls);
      this.selectedPowers.set([]);
      this.selectedSpells.set([]);
      this.selectedSpellSchools.set([]);
      this.selectedFreeSkills.set([]);
      this.selectedOrChoices.set({});
    });

    // Reseta as escolhas raciais e abre o modal adequado ao trocar de raça
    this.form.controls.race_id.valueChanges.subscribe(() => {
      this.flexibleChoices.set([]);
      this.selectedSubtype.set(null);
      setTimeout(() => {
        if (this.hasSubtypes)      this.showSubtypeModal.set(true);
        else if (this.hasFlexibleBonus) this.showFlexModal.set(true);
      }, 0);
    });

    this.characterService.getCreationOptions().subscribe({
      next: (opts) => {
        this.options.set(opts);
        this.loading.set(false);
        // Se já houver uma classe selecionada ao carregar, atualiza o signal
        const classId = this.form.controls.class_id.value;
        if (classId) {
          const cls = opts.classes.find(c => c.id === +classId) ?? null;
          this.selectedClassSig.set(cls);
        }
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

  /** True se a raça selecionada tem bônus de atributo a escolha do jogador. */
  get hasFlexibleBonus(): boolean {
    return (this.selectedRace?.attribute_modifiers?.flexible?.count ?? 0) > 0;
  }

  /** Quantos atributos o jogador deve escolher. */
  get flexibleCount(): number {
    return this.selectedRace?.attribute_modifiers?.flexible?.count ?? 0;
  }

  /** Valor do bônus flexível (geralmente +1). */
  get flexibleValue(): number {
    return this.selectedRace?.attribute_modifiers?.flexible?.value ?? 1;
  }

  /** Atributos excluídos do bônus flexível (ex: Lefou não pode escolher Carisma). */
  get flexibleExclude(): string[] {
    return this.selectedRace?.attribute_modifiers?.flexible?.exclude ?? [];
  }

  isFlexExcluded(key: AttrKey): boolean {
    return this.flexibleExclude.includes(key);
  }

  // ── Sub-raça (Suraggel etc.) ──────────────────────────────────────────────────

  /** True se a raça tem sub-variantes com modificadores distintos. */
  get hasSubtypes(): boolean {
    return !!this.selectedRace?.attribute_modifiers?.subtypes;
  }

  /** Mapa { nomeSubtipo: { atributo: valor } } da raça. */
  get subtypes(): Record<string, Record<string, number>> {
    return this.selectedRace?.attribute_modifiers?.subtypes ?? {};
  }

  /** Lista de nomes de subtipo disponíveis (ex: ['aggelus', 'sulfure']). */
  get subtypeKeys(): string[] {
    return Object.keys(this.subtypes);
  }

  /** Formata os modificadores de um subtipo para exibição ("+2 Sab, +1 Car"). */
  subtypeModsText(subtypeKey: string): string {
    const mods = this.subtypes[subtypeKey] ?? {};
    return Object.entries(mods)
      .map(([k, v]) => `${v >= 0 ? '+' : ''}${v} ${this.abbr(k)}`)
      .join(', ');
  }

  isFlexChosen(key: AttrKey): boolean {
    return this.flexibleChoices().includes(key);
  }

  toggleFlexAttr(key: AttrKey): void {
    this.flexibleChoices.update(current => {
      if (current.includes(key)) return current.filter(k => k !== key);
      if (current.length >= this.flexibleCount) return current;
      return [...current, key];
    });
  }

  /** Retorna o modificador racial total de um atributo (fixo + subtipo + flexível). */
  getRacialModifier(key: AttrKey): number {
    const fixed   = this.selectedRace?.attribute_modifiers?.fixed?.[key] ?? 0;
    const subKey  = this.selectedSubtype();
    const subBonus = subKey ? (this.subtypes[subKey]?.[key] ?? 0) : 0;
    const flex    = this.isFlexChosen(key) ? this.flexibleValue : 0;
    return fixed + subBonus + flex;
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

  /** Retorna "Força (For)" para exibição na revisão. */
  attrFullLabel(key: string): string {
    const found = this.attrLabels.find(a => a.key === key);
    return found ? `${found.label} (${found.abbr})` : key;
  }

  abbr(attrKey: string): string {
    const map: Record<string, string> = {
      strength: 'For', dexterity: 'Des', constitution: 'Con',
      intelligence: 'Int', wisdom: 'Sab', charisma: 'Car',
    };
    return map[attrKey] ?? attrKey;
  }

  // ── Classe ───────────────────────────────────────────────────────────────────

  get selectedClass(): CharacterClass | null {
    return this.selectedClassSig();
  }

  onClassChange(): void {
    const cls = this.options()?.classes.find(c => c.id === +this.form.controls.class_id.value) ?? null;
    this.selectedClassSig.set(cls);
    this.selectedPowers.set([]);
    this.selectedSpells.set([]);
    this.selectedSpellSchools.set([]);
    this.selectedFreeSkills.set([]);
    this.selectedOrChoices.set({});
  }

  countSpellsForSchool(school: string): number {
    return (this.selectedClass?.available_spells ?? []).filter(s => s.school === school).length;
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

  /** Quantas escolas o jogador deve escolher (vem do campo da classe). */
  get schoolsToChoose(): number {
    return this.selectedClass?.spell_schools_to_choose ?? 0;
  }

  /** True se a classe exige seleção de escolas. */
  get hasSchoolSelection(): boolean {
    return this.schoolsToChoose > 0;
  }

  /** Escolas únicas presentes nos feitiços da classe, ordenadas. */
  get availableSpellSchools(): string[] {
    const spells = this.selectedClass?.available_spells ?? [];
    const schools = [...new Set(spells.map(s => s.school).filter((s): s is string => !!s))];
    return schools.sort();
  }

  /** True se as escolhas de escola estão completas. */
  get schoolSelectionComplete(): boolean {
    return !this.hasSchoolSelection || this.selectedSpellSchools().length === this.schoolsToChoose;
  }

  /** Feitiços filtrados pelas escolas escolhidas (ou todos se sem seleção). */
  get availableSpells(): ClassSpell[] {
    const all = this.selectedClass?.available_spells ?? [];
    if (!this.hasSchoolSelection) return all;
    const chosen = new Set(this.selectedSpellSchools());
    if (chosen.size === 0) return [];
    return all.filter(s => s.school && chosen.has(s.school));
  }

  get initialSpells(): number {
    return this.selectedClass?.initial_spells ?? 0;
  }

  toggleSpellSchool(school: string): void {
    this.selectedSpellSchools.update(current => {
      if (current.includes(school)) {
        // deselecionar escola → limpar feitiços dessa escola
        this.selectedSpells.update(sp =>
          sp.filter(name => {
            const spell = this.selectedClass?.available_spells?.find(s => s.name === name);
            return spell?.school !== school;
          })
        );
        return current.filter(s => s !== school);
      }
      if (current.length >= this.schoolsToChoose) return current;
      return [...current, school];
    });
  }

  isSchoolSelected(school: string): boolean {
    return this.selectedSpellSchools().includes(school);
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

  // ── Perícias ─────────────────────────────────────────────────────────────────

  get skillsData() {
    // selectedClassSig pode não ter sido inicializado se a classe veio de init;
    // tenta via signal primeiro, depois faz lookup direto pelo form value.
    const cls = this.selectedClassSig()
      ?? this.options()?.classes.find(c => c.id === +this.form.controls.class_id.value)
      ?? null;
    return cls?.initial_skills_data ?? null;
  }
  get mandatorySkills(): string[] { return this.skillsData?.fixed ?? []; }
  get orGroups(): string[][] { return this.skillsData?.or_groups ?? []; }

  /** Perícias livres concedidas pela classe (sem o modificador de INT). */
  get classFreeSkillCount(): number { return this.skillsData?.free_count ?? 0; }

  /** Perícias livres adicionais pelo modificador de Inteligência (final, com raça). */
  get intSkillBonus(): number {
    const baseInt = +this.form.controls.intelligence.value;
    return Math.max(0, baseInt + this.getRacialModifier('intelligence'));
  }

  /** Limite total de perícias livres (regra T20: free_count da classe + mod de INT). */
  get freeSkillCount(): number { return this.classFreeSkillCount + this.intSkillBonus; }

  /** Perícias já travadas (obrigatórias + escolhas de or-group). */
  get allLockedSkills(): string[] {
    const orPicks = Object.values(this.selectedOrChoices());
    return [...this.mandatorySkills, ...orPicks];
  }

  /** Catálogo disponível para escolhas livres (exclui as já travadas). */
  get availableFreeSkills(): string[] {
    const locked = new Set(this.allLockedSkills);
    return ALL_SKILLS.filter(s => !locked.has(s));
  }

  /** Todas as perícias treinadas (para envio ao backend). */
  get allTrainedSkills(): string[] {
    return [...new Set([...this.allLockedSkills, ...this.selectedFreeSkills()])];
  }

  /** Verifica se todas as escolhas de perícias estão completas. */
  get skillsComplete(): boolean {
    const orDone = this.orGroups.every((_, i) => !!this.selectedOrChoices()[i]);
    const freeDone = this.selectedFreeSkills().length === this.freeSkillCount;
    return orDone && freeDone;
  }

  setOrChoice(groupIndex: number, skill: string): void {
    this.selectedOrChoices.update(c => {
      const next = { ...c, [groupIndex]: skill };
      // Remove da lista de livres se estava lá
      this.selectedFreeSkills.update(fs => fs.filter(s => s !== skill));
      return next;
    });
  }

  toggleFreeSkill(skill: string): void {
    this.selectedFreeSkills.update(current => {
      if (current.includes(skill)) return current.filter(s => s !== skill);
      if (current.length >= this.freeSkillCount) return current;
      return [...current, skill];
    });
  }

  isFreeSkillSelected(skill: string): boolean {
    return this.selectedFreeSkills().includes(skill);
  }

  getSkillInfo(skill: string): { attr: string; desc: string } | null {
    return SKILL_INFO[skill] ?? null;
  }

  getOrChoice(groupIndex: number): string {
    return this.selectedOrChoices()[groupIndex] ?? '';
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
    if (step === 'race') {
      const raceOk    = f.race_id.value > 0;
      const subtypeOk = !this.hasSubtypes || this.selectedSubtype() !== null;
      const flexOk    = !this.hasFlexibleBonus || this.flexibleChoices().length === this.flexibleCount;
      return raceOk && subtypeOk && flexOk;
    }
    if (step === 'class')      return f.class_id.value > 0;
    if (step === 'origin')     return f.origin_id.value > 0;
    if (step === 'powers')     return this.selectedPowers().length === this.powersAtCreation;
    if (step === 'skills')     return !this.skillsData || this.skillsComplete;
    if (step === 'spells') {
      return this.schoolSelectionComplete && this.selectedSpells().length === this.initialSpells;
    }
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
      racial_subtype:      this.selectedSubtype(),
      racial_flex_choices: this.flexibleChoices(),
      origin_benefits:     this.selectedBenefits(),
      trained_skills:      this.allTrainedSkills,
      chosen_spell_schools: this.selectedSpellSchools().length > 0
        ? this.selectedSpellSchools()
        : undefined,
      powers:              this.selectedPowers(),
      spells:              this.selectedSpells(),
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
