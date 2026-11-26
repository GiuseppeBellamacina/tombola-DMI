/** Estrae uno tra i numeri rimasti; `rand` iniettabile per i test. */
export function pick(remaining: number[], rand: () => number): number {
	return remaining[Math.floor(rand() * remaining.length)];
}
