#!/usr/bin/env node
// Lab runner. Walks labs/*/ and runs each language's checks: C++ is compiled and
// run, Python runs its test (or demo), Rust runs if cargo is present. Node standard
// library only, no dependencies. Exits non-zero when any check fails.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const labsDir = join(here, '..', 'labs');

let passed = 0;
let failed = 0;
let skipped = 0;

// Run a command, capturing stdout, and stderr when it fails.
function run(command, args, options = {}) {
	try {
		const stdout = execFileSync(command, args, {
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'pipe'],
			...options,
		});
		return { ok: true, output: stdout };
	} catch (error) {
		const stderr = error.stderr ? error.stderr.toString() : '';
		const stdout = error.stdout ? error.stdout.toString() : '';
		return { ok: false, output: stderr || stdout || String(error) };
	}
}

function cargoAvailable() {
	try {
		execFileSync('cargo', ['--version'], { stdio: 'ignore' });
		return true;
	} catch {
		return false;
	}
}

// Compile src/main.cpp with g++ into a temp dir, then run the binary.
function runCpp(dir) {
	const main = join(dir, 'src', 'main.cpp');
	if (!existsSync(main)) return { status: 'skip', detail: 'no src/main.cpp' };
	const outDir = mkdtempSync(join(tmpdir(), 'lab-'));
	try {
		const bin = join(outDir, 'lab');
		const compile = run('g++', ['-std=c++20', '-Wall', '-Wextra', main, '-o', bin]);
		if (!compile.ok) return { status: 'fail', detail: compile.output };
		const exec = run(bin, []);
		return exec.ok ? { status: 'pass' } : { status: 'fail', detail: exec.output };
	} finally {
		rmSync(outDir, { recursive: true, force: true });
	}
}

// Run the test file (test_*.py) with python3, or the demo, from inside the dir.
function runPython(dir) {
	const files = readdirSync(dir);
	const tests = files.filter((f) => /^test_.*\.py$/.test(f)).sort();
	const script = tests[0] || (files.includes('demo.py') ? 'demo.py' : null);
	if (!script) return { status: 'skip', detail: 'no test or demo' };
	const res = run('python3', [script], { cwd: dir });
	return res.ok ? { status: 'pass' } : { status: 'fail', detail: res.output };
}

// Run the Rust crate's tests with cargo, or skip when cargo is missing. The
// labs are library crates with a tests/ directory, so this is cargo test, not
// cargo run (which needs a binary target).
function runRust(dir, hasCargo) {
	if (!hasCargo) return { status: 'skip', detail: 'cargo not found' };
	const res = run('cargo', ['test', '--quiet'], { cwd: dir });
	return res.ok ? { status: 'pass' } : { status: 'fail', detail: res.output };
}

const hasCargo = cargoAvailable();
const runners = [
	['cpp', runCpp],
	['python', runPython],
	['rust', (dir) => runRust(dir, hasCargo)],
];

for (const lab of readdirSync(labsDir).sort()) {
	const labDir = join(labsDir, lab);
	if (!statSync(labDir).isDirectory()) continue;
	for (const [lang, runner] of runners) {
		const dir = join(labDir, lang);
		if (!existsSync(dir)) continue;
		const { status, detail } = runner(dir);
		const label = `${lab}/${lang}`;
		if (status === 'pass') {
			passed += 1;
			console.log(`PASS ${label}`);
		} else if (status === 'skip') {
			skipped += 1;
			console.log(`SKIP ${label} (${detail})`);
		} else {
			failed += 1;
			const firstLine = detail.split('\n').find((line) => line.trim()) || 'failed';
			console.log(`FAIL ${label}: ${firstLine}`);
		}
	}
}

console.log('');
console.log(`${passed} passed, ${failed} failed, ${skipped} skipped`);
process.exit(failed > 0 ? 1 : 0);
