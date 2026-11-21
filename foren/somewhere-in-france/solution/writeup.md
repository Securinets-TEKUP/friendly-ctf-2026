# somewhere-in-france — Writeup

## Category
foren (OSINT)

## Flag
Securinets{plastic_attack,france,october,2018,place_de_la_republique,48.86,2.36}

## Challenge files
- `handout/Somewhere in France.jpg` — the source photograph.

## Intended solution

1. **Identify the location.**
   The monument visible in the photo is recognizable as the Monument à la
   République, the central statue at **Place de la République** in Paris.
   A reverse image search (Google Lens / TinEye / Yandex) on the photo, or
   direct recognition of the statue's distinctive bronze figure and base
   reliefs, confirms this.

2. **Identify the event from the sign.**
   A sign/banner visible in the crowd identifies this as a **"Plastic
   Attack"** demonstration — a protest movement where participants unwrap
   plastic packaging in public to pressure retailers over excess
   packaging waste. Searching `"plastic attack" Place de la République`
   returns news coverage placing this specific protest in **October
   2018**.

3. **Refine the coordinates via Street View.**
   Using Google Street View at Place de la République, match the camera
   angle, surrounding building facades, and the monument's position in
   frame to the photo to pinpoint the photographer's approximate
   standing position:

   ```
   48.8673834, 2.3636655
   ```

4. **Round to the required precision (2 decimal places):**

   ```
   48.86, 2.36
   ```

5. **Assemble the flag** in the required field order (protest name,
   country, month, year, place name, lat, lon), all lowercase, no
   spaces:

   ```
   Securinets{plastic_attack,france,october,2018,place_de_la_republique,48.86,2.36}
   ```

## Reference
- Street View: https://www.google.com/maps/place/Monument+%C3%A0+la+R%C3%A9publique/@48.8673834,2.3636655

## Verification (pre-release checklist)
- [ ] `exiftool handout/*.jpg` checked — GPS/date metadata stripped or
      intentionally left, as decided.
- [ ] `strings handout/*.jpg | grep Securinets` returns nothing.
- [ ] Flag field order in `kona.yaml` matches the description exactly:
      protest_name, country, month, year, place_name, lat, lon.
- [ ] Coordinates in the flag round correctly from the verified true
      coordinates (48.8673834 → 48.86, 2.3636655 → 2.36).
