# Design

Kindling is a campsite at night. Everything is dark pine, and the fire is the only bright thing on screen.

The fire is also the state of the app. Each film you keep adds a log, up to seven, and it burns a little higher. A tossed poster chars from the bottom up as it falls in, and the fire flares.

## Colour

Tokens live in `src/app/globals.css`. Nothing outside this list is used, apart from the posters, the service logos and the colours inside the scene itself.

| Token | Value | Use |
| --- | --- | --- |
| `night` | `#0c1413` | Page |
| `pine` | `#131d1b` | Panels and sheets |
| `moss` | `#1b2725` | Controls, the selected tab |
| `fern` | `#283633` | Hover |
| `cream` | `#f5ebdc` | Titles, and the Keep button |
| `linen` | `#c4bcad` | Body text |
| `ash` | `#979286` | Captions |
| `ember` | `#f4953f` | The one accent: the main action, a filter that is set, a count |
| `coal` | `#1e1208` | Text on ember or cream |
| `fresh`, `rotten` | `#ea6550`, `#9bae55` | Tomatometer only, split at 60% |

Depth comes from stepping up a surface, plus a hairline of cream at 10%. Shadows are for things that float over the scene: cards, sheets and the deck controls.

## Type

**National Park** is the lettering from American national park signs. It does all the interface work, in 400 and 500.

**Literata** is a book face, used only for film descriptions, the part you would read aloud.

| Style | Size | Weight |
| --- | --- | --- |
| Film page title | 56/58, 40/44 on phones | 500 |
| Page title | 34/40 | 500 |
| Section | 24/32 | 500 |
| Large score | 30/32 | 500 |
| Body | 15/22 | 400 |
| Story | 16/26 Literata | 400 |
| Caption | 13/18 | 400 |

Numbers use tabular figures. Everything is sentence case.

## Shape and space

Spacing sits on a 4px grid. Radii are 6 for tags, 10 for controls, 14 for cards and 18 for panels. A control inside a padded card keeps the smaller radius, so the corners stay parallel.

## Motion

One curve, `cubic-bezier(0.22, 1, 0.36, 1)`.

- Hover and press: 150ms. Colour changes, and a press shrinks by 3%
- Things that arrive: 420ms, a fade and a 10px rise
- A kept card leaves in 380ms. A burning poster takes 950ms
- Only the fire, its embers and loading placeholders loop. The fire stops when it is off screen or the tab is hidden

With reduced motion on, the fire is a still picture, posters disappear instead of burning and the fire picks straight away.

## Words

Plain and short, with the campfire kept to a few places: "Toss", "Light the fire", "Let the fire pick", and Ember and Ash as names for anyone who leaves theirs blank. Say where a film can be watched before anything else. If it isn't on Netflix in Ireland, say so.
