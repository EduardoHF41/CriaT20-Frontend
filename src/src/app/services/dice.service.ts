import { Injectable, signal } from '@angular/core';

export interface DiceGroup {
  sides: number;
  results: number[];
}

export interface DiceRollResult {
  label: string;
  rolls: DiceGroup[];
  modifier: number;
  total: number;
  timestamp: Date;
}

@Injectable({ providedIn: 'root' })
export class DiceService {
  readonly history = signal<DiceRollResult[]>([]);

  /** Roll `count` dice of `sides` sides. Returns individual results. */
  roll(sides: number, count: number): number[] {
    return Array.from({ length: count }, () =>
      Math.floor(Math.random() * sides) + 1
    );
  }

  addToHistory(result: DiceRollResult): void {
    this.history.update(h => [result, ...h].slice(0, 30));
  }

  /**
   * Roll dice, compute total, store in history and return the result.
   * `dice` is an array so multi-dice rolls (e.g. 1d20 + 1d6) are supported.
   */
  rollAndAdd(
    label: string,
    dice: { sides: number; count: number }[],
    modifier: number
  ): DiceRollResult {
    const rolls = dice.map(d => ({
      sides: d.sides,
      results: this.roll(d.sides, d.count),
    }));
    const diceSum = rolls.flatMap(r => r.results).reduce((a, b) => a + b, 0);
    const result: DiceRollResult = {
      label,
      rolls,
      modifier,
      total: diceSum + modifier,
      timestamp: new Date(),
    };
    this.addToHistory(result);
    return result;
  }
}
