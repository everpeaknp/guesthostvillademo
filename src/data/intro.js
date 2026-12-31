/** Runs before the first paint: the opening plays every time the home page is loaded or refreshed, not when a guest comes back to it from another page of the site. */
export const introScript = `(function(d){if(location.pathname!=='/'||matchMedia('(prefers-reduced-motion: reduce)').matches)d.dataset.intro='seen'})(document.documentElement)`
