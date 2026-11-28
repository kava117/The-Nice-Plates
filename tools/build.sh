#!/bin/sh
# Bundle js/ into dist/deck.js (one IIFE, so the deck opens from file:// with no server), then
# copy script.md into the speaker notes.
cd "$(dirname "$0")/.." && ./node_modules/.bin/esbuild js/deck.js --bundle --format=iife --outfile=dist/deck.js --target=es2020 --loader:.musicxml=text --loader:.mp3=binary --log-level=warning && python3 -I tools/notes.py
