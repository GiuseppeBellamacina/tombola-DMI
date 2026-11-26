import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pick } from './pick.ts';

test('90 estrazioni senza ripetizioni', () => {
	let remaining = Array.from({ length: 90 }, (_, i) => i + 1);
	const out: number[] = [];
	while (remaining.length) {
		const n = pick(remaining, Math.random);
		out.push(n);
		remaining = remaining.filter((x) => x !== n);
	}
	assert.equal(new Set(out).size, 90);
	assert.equal(Math.min(...out), 1);
	assert.equal(Math.max(...out), 90);
});
