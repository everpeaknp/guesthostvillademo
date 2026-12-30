# G'Host Villa home page

## Brief
A family-run villa, restaurant and bar on the Sarangkot ridge above Pokhara. Guests decide here whether to book a room, a meal plan or the whole place. Fixed by the owner: the white mountain edge under the hero, the footer, black figures, no small labels above headings.

The owner does not want menu items on the home page: the restaurant gets a short introduction and a link to the menu.

## Concepts considered
| Idea | Anchor | Signature | Orig / Fit / Feasible / Portable |
|---|---|---|---|
| **One line**: a single pen line draws the hill as you scroll | the real outline of the two houses and the range seen from them | the line traces the houses, then the photograph appears under it | 4 / 5 / 5 / 2 |
| A day of weather: mist lifts from the valley through the page | the morning sea of fog below Sarangkot | fog layers clear on scroll | 3 / 4 / 3 / 3 |
| Your gracious host: the villa hands you over from room to table to road | the name | a host's handwritten notes | 3 / 4 / 4 / 4 |

Picked the first: the drawing is traced from this building and this range, so it cannot be moved to another hotel.

## Concept card
- Idea: one pen line draws the hill, and the real place appears behind it.
- Metaphor: a sketchbook carried up the road to Sarangkot.
- Signature: the line traces the villa and the pyramid roof, then the photo develops under the line.
- Emotion: quiet, early, high up.
- Motion verb: draw. Lines draw, photos sit still in their frames while the view slides behind them.
- Screenshot: half pen line, half morning mist.

## The places the drawing appears
0. Hero: the headline "Stay above the Clouds" stands behind the roofs. The owner does not want a drawing over the hero photo. Clouds drift between the valley and the houses (`cloud-bank.webp`, `cloud-wisp.webp`); the thick bank stays below the headline so the white words stay readable. Under the mountain edge a pencil drawing of the valley ends the sentence: "with Pokhara at your feet". It is made from the owner's photo `hero-ridge.jpg`.
2. "Around the villa": no drawing and no green ground (the owner turned both down). One full-width window with four views; the names under the heading switch between them (`ViewStage.jsx`).
   The little details sit under the ratings (`VillaDetails.jsx`): the 27 December photo collage with two number cards, checklist and opening amenity buttons, brought back at the owner's request.
   Rooms are one price list beside one picture (`RoomIndex.jsx`). Meal plans and groups are a sentence the guest completes (`StayPlanner.jsx`), priced by the same rules as the rooms page. Experiences are four doors that open (`Experiences.jsx`); only things the villa already offers, plus paragliding and Phewa Lake nearby.

## Seasons

The dropdown in the menu bar (`SeasonMenu.jsx`) changes the whole site: colours, hero, room and mountain photos, and what falls over the hero (`Weather.jsx`: petals, rain, leaves). The choice is remembered on the device. Without a choice the site keeps its usual green and gold. Colours are the `--c-*` variables at the end of `globals.css`; never write a brand colour as a hex value. White surfaces take the paper tint of the season; white text stays white. The photos in `public/images/seasons` are our own, recoloured, and the menu says so. The footer keeps its own dark ground.
3. The road: a boat on the lake, the bends, the villa at the top.

## System
- Ground #FFFFFF, ink #1F3D2B, muted ink at 75%, hairline ink at 15%, accent #E5A924.
- No second typeface. The word that used to be in script ("above", "Pokhara") is Crimson Text italic.
- Crimson Text for everything: headings at 400, copy, labels, prices and forms. Running text uses font-size-adjust 0.46 so it stays easy to read. Section headings 2.5rem to 5rem, tracking -0.035em.
- Apple-like spacing: `.air` 6rem to 11rem above and below, `.air-gap` 2.5rem to 5rem under a heading, 1.25rem between tiles.
- One radius: 1.75rem. Hairlines, no shadows on content.
- Frames stay on the grid. Only what is inside a frame moves.
- One spring (`PEN`) for everything tied to scroll. Transforms, opacity and stroke only.
- At rest: clouds drift behind the houses in the hero.
- Reduced motion: every line is already drawn, nothing pins.
