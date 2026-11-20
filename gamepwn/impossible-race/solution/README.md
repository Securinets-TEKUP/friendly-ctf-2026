# Impossible Race — Solution

## Flag
`Securinets{N33d_F0r_H4ck}`

## Solve Path
1. Launch the game and start the race
2. Open Cheat Engine, attach to the Godot process
3. **Speed hack (easiest):** Scan for float `55.0` (player max speed), change to `500.0` — you outrun the AI easily
4. **Lap hack (alternative):** Scan for 4-byte int `0` at start, `1` after first lap — set to `2`, cross finish line once more to win
5. Flag appears as letter sprites on the win screen

## Why Normal Play is Impossible
- Player max speed: 55 units/sec
- AI speed: 85 units/sec (55% faster)
- AI follows perfect racing line at constant speed
- Player finishes lap 2 when AI completes lap 3
