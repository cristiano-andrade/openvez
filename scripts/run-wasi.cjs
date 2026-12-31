'use strict';

// Cargo passes the test binary followed by the Rust test harness arguments.
const { readFileSync } = require('node:fs');
const { WASI } = require('node:wasi');

const args = process.argv.slice(2);
const wasi = new WASI({ version: 'preview1', args });
const tests = new WebAssembly.Module(readFileSync(args[0]));
process.exitCode = wasi.start(new WebAssembly.Instance(tests, wasi.getImportObject()));
