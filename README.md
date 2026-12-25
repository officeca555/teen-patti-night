# Teen Patti Night

The table goes on the projector. Every player's cards stay on their own phone. 2 to 8 players, play chips only.

## Start it on a laptop
1. Install Node.js (LTS) from https://nodejs.org. This is needed once.
2. On Windows, double-click **Start on Windows.bat**. On a Mac, open Terminal in this folder and run `node server.js`.
3. Open http://localhost:3000, drag the window to the projector and press **Full screen**.
4. Players join the same Wi-Fi and scan the code. If Windows asks about the firewall, allow it on private networks.

If phones can't open the page, the Wi-Fi is probably keeping devices apart (common on guest Wi-Fi). Use a phone hotspot, or put the game online.

## Rules used
- Boot is 10. Everyone starts with 1,000 chips.
- Blind players bet the stake or double it. Players who have seen their cards bet twice as much (chaal).
- Trail, pure sequence, sequence, colour, pair, high card. A-K-Q is the top sequence, then A-2-3.
- Show: only when two players are left. A seen player can't ask a blind player for a show. On equal hands, the one who asked loses.
- Side show: from the third player up, a seen player can ask the seen player before them to compare. They may refuse.
- The stake stops at blind 80 / chaal 160. At a pot of 1,500 everyone shows.
- If you can't afford the bet, you can go all in and everyone shows. The best hand takes the whole pot.
- With under 40 chips the house lends you 500. Loans are taken off your final score.
- 40 seconds per turn, then you pack.

Games: Classic, Muflis (lowest wins), AK47 (A, K, 4, 7 are jokers), Joker (one rank is wild), Surprise (changes every hand).

Tables live in memory: restarting the server closes them.

## Online, on a free host
A free server sleeps after about 15 minutes without visitors and takes up to a minute to wake. A computer that has opened the game before shows a "Setting the table" page meanwhile (`public/sw.js`, `public/wake.html`). While the wall is open it keeps the server awake through breaks of up to 3 hours.

## The artwork
The table, chips, medallions and backgrounds were rendered in Blender (`art/scene.py`); the card sheet and felt print come from `art/cards.js`, and `art/assets.py` turns the renders into `public/*.webp`. The paths in those scripts point at `/tmp/art`. Court card pictures: Vector Playing Cards by Byron Knoll, public domain. Fonts: Marcellus and Hanken Grotesk (SIL Open Font License).
