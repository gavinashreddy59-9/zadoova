# New home page, working notes (branch new-home-v4)

This branch holds the new Zadoova home page. It is NOT live. The live site is the `main` branch.
Never merge or push to `main` unless the owner (Avinash) clearly says yes in the chat.

## Files
- `index.html`, `assets/css/home.css`, `assets/js/home.js`, `assets/vendor/` (GSAP)
- The previous home page is kept as `index-old-8dec.html`.
- Preview: `python3 -m http.server 4173` in this folder, then open http://localhost:4173

## Where it stands
- Look: flat colour bands on warm paper. No dark page, no glow, no glass blur.
- Three colour choices are built into `home.css` (`html[data-pal]`): 1 bottle green and blush (default), 2 royal blue and marigold (`data-pal="b"`), 3 navy and butter (`data-pal="c"`). The owner has not picked yet. After the pick, delete the two unused rules.
- Checked at 1440, 820 and 390 wide: no errors, no sideways scroll, clinic sample works, reduced motion works.

## Still to do
- Colour pick by the owner.
- Five film slots are empty on purpose. The owner adds the films later.
- The order page and the nine service pages still have the older design.
- The 3D property clip needs the property owner's OK before it goes live.

## House rules for this site
- Reply to the owner in plain, simple English, with time estimates.
- Change only what is asked. Look at every page at desktop and phone width before showing it.
- Font: Outfit. Plain top bar. No side rail, no theme switch, no price pills in the top bar.
- Orange is only the dot in the logo. No purple gradients. No brown palette.
- No made-up brands, reviews, numbers or counters. No emoji as icons (SVG only). No long dashes.
- Copy is short and plain. Say "our team". Reels come back in 24 hours, websites go live in one week.
