'use strict';

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// Objects merge key by key; arrays and scalars replace, the way a site's own
// value replaces the theme's for the options the theme takes whole.
function merge(base, over) {
  if (!isObject(base) || !isObject(over)) return over === undefined ? base : over;
  const out = Object.assign({}, base);
  for (const [key, value] of Object.entries(over)) out[key] = merge(base[key], value);
  return out;
}

module.exports = { merge };
