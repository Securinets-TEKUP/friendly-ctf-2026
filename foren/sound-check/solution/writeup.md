# sound-check — Writeup

## Category
foren

## Flag
Securinets{1n_Pl4in_S1ght}

## Challenge files
- `handout/SuspiciousAudio.wav` — audio file with the flag encoded into its
  spectrogram.

## Intended solution

1. Open `SuspiciousAudio.wav` in Audacity (or any tool that renders a
   spectrogram: `sox`, `baudline`, Python + `matplotlib.specgram`, etc.).
2. In Audacity: click the dropdown arrow next to the track name →
   **Spectrogram** (instead of the default Waveform view).
3. The flag text appears rendered directly in the frequency/time plot:

   ```
   Securinets{1n_Pl4in_S1ght}
   ```

4. Submit the flag.

## Alternative tooling
Players without Audacity can reproduce the same result with:

```bash
sox SuspiciousAudio.wav -n spectrogram -o out.png
```
or in Python:
```python
import matplotlib.pyplot as plt
from scipy.io import wavfile

rate, data = wavfile.read("SuspiciousAudio.wav")
plt.specgram(data, Fs=rate)
plt.show()
```

## Generation notes
- The audio was produced with [tool/script name — fill in what you used,
  e.g. an image-to-spectrogram encoder], mapping the flag text rendered as
  an image into frequency bands over time.
- Approx duration: [fill in] seconds. Frequency range used: [fill in] Hz.
- See `solution/README.md` for parameters.

## Verification (pre-release checklist)
- [x] `strings handout/SuspiciousAudio.wav | grep Securinets` returns nothing
      (flag is not recoverable as plain text).
- [x] Flag is legible in Audacity's default spectrogram zoom level without
      needing custom frequency-axis adjustments.
- [ ] File size is reasonable for a handout (confirm with `du -sh`).
