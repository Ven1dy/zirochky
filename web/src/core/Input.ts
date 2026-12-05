/** Keyboard state (polled, like Godot's Input.is_key_pressed) plus key-press events. */

export type KeyHandler = (code: string) => void;

const GAME_KEYS = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter', 'NumpadEnter', 'Escape',
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyM', 'KeyF', 'KeyL',
]);

export class Input {
  private readonly down = new Set<string>();
  private readonly handlers: KeyHandler[] = [];

  constructor(target: Window = window) {
    target.addEventListener('keydown', (e) => {
      // Leave browser shortcuts (Ctrl+F, Ctrl+L, Cmd+M...) alone.
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (GAME_KEYS.has(e.code)) e.preventDefault();
      if (!e.repeat) for (const h of this.handlers) h(e.code);
      this.down.add(e.code);
    });
    target.addEventListener('keyup', (e) => this.down.delete(e.code));
    target.addEventListener('blur', () => this.down.clear());
  }

  /** Called once per key press (no auto-repeat). */
  onPress(h: KeyHandler): void {
    this.handlers.push(h);
  }

  isDown(...codes: string[]): boolean {
    for (const c of codes) if (this.down.has(c)) return true;
    return false;
  }

  /** -1 / 0 / 1 from two key groups. */
  axis(neg: readonly string[], pos: readonly string[]): -1 | 0 | 1 {
    const v = (this.isDown(...pos) ? 1 : 0) - (this.isDown(...neg) ? 1 : 0);
    return v as -1 | 0 | 1;
  }
}

export const LEFT_KEYS = ['ArrowLeft', 'KeyA'] as const;
export const RIGHT_KEYS = ['ArrowRight', 'KeyD'] as const;
export const GAS_KEYS = ['ArrowUp', 'KeyW'] as const;
export const BRAKE_KEYS = ['ArrowDown', 'KeyS'] as const;
export const START_KEYS = ['Enter', 'NumpadEnter', 'Space'] as const;
