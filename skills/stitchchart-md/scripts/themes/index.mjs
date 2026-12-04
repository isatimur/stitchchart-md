// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import sampler from './sampler.mjs';
import nordic from './nordic.mjs';
import contrast from './contrast.mjs';
import pixel from './pixel.mjs';
import booklet from './booklet.mjs';

export const THEMES = Object.fromEntries([sampler, nordic, contrast, pixel, booklet].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'sampler';
