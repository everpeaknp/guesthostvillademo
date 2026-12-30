// The four seasons. Choosing one in the menu bar changes the colours and photos of the whole site.
// Colours and photo swaps: end of globals.css. Weather over the hero: Weather.jsx.
// Temperatures are usual lows and highs in Pokhara; the ridge is a little cooler.
// The pictures in public/images/seasons are our own photos, recoloured. Replace a file there to use a real one.
export const seasons = [
  { id: 'spring', name: 'Spring', months: 'March to May', temp: '13 to 30 °C', swatch: ['#74253F', '#EE8FA2'] },
  { id: 'monsoon', name: 'Monsoon', months: 'June to September', temp: '21 to 30 °C', swatch: ['#0E4A4C', '#5CC0A4'] },
  { id: 'autumn', name: 'Autumn', months: 'October and November', temp: '13 to 27 °C', swatch: ['#6A3414', '#EC8F22'] },
  { id: 'winter', name: 'Winter', months: 'December to February', temp: '7 to 22 °C', swatch: ['#1F3759', '#F2A97C'] },
]

export const SEASON_KEY = 'villa-season'

export const seasonScript = `try{var s=localStorage.getItem('${SEASON_KEY}');if(${JSON.stringify(seasons.map((item) => item.id))}.indexOf(s)>-1)document.documentElement.dataset.season=s}catch(e){}`
