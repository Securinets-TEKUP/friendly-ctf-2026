# dancing-men — Writeup

## Category
crypto

## Flag
Securinets{letsdance}

## Challenge files
- `handout/message.png` — the encoded message, rendered as a row of
  Dancing Men stick-figure glyphs.
- `handout/legend.png` — the A-Z pose-to-letter key (provided to players).

## Background
The cipher is the one from Arthur Conan Doyle's *The Adventure of the
Dancing Men* (1903): each letter of the alphabet is represented by a
stylized stick-figure pose. It's a straightforward monoalphabetic
substitution — once you have the key, decoding is direct lookup, no
frequency analysis required.

## Intended solution

1. Open `handout/legend.png` and `handout/message.png` side by side.
2. For each figure in `message.png`, find the matching pose in the
   legend and write down its letter.
3. Reading the figures left to right gives:

   ```
   LETSDANCE
   ```

4. Wrap it in the flag format:

   ```
   Securinets{letsdance}
   ```

5. Submit the flag.

## Verification (pre-release checklist)
- [ ] `strings handout/*.png | grep Securinets` returns nothing (flag
      text is not embedded as plain metadata, only as encoded glyphs).
- [ ] Every pose in `message.png` has a visually distinct match in
      `legend.png` (no two letters look identical at handout resolution).
- [ ] `kona.yaml` flag field matches exactly: `Securinets{letsdance}`.
- [ ] `attachments` lists only `message.png` and `legend.png`, not
      anything under `solution/`.
