/** Event emitter kecil yang jalan di Node maupun browser. */
export class Emitter<E extends object> {
  private handlers = new Map<keyof E, Set<(arg: any) => void>>();

  /** Mengembalikan fungsi untuk berhenti mendengarkan. */
  on<K extends keyof E>(event: K, fn: (arg: E[K]) => void): () => void {
    let set = this.handlers.get(event);
    if (!set) this.handlers.set(event, (set = new Set()));
    set.add(fn);
    return () => void set!.delete(fn);
  }

  protected emit<K extends keyof E>(event: K, arg: E[K]): void {
    for (const fn of [...(this.handlers.get(event) ?? [])]) {
      try { fn(arg); } catch (err) { console.error(err); }
    }
  }
}
