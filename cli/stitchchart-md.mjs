#!/usr/bin/env node
// Entry point for `npx stitchchart-md`. A thin wrapper: the engine lives inside the
// skill folder, so a skill installed on its own carries the same CLI.
import { main } from '../skills/stitchchart-md/scripts/stitchchart-md.mjs';

main();
