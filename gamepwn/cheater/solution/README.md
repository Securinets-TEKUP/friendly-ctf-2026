# Cheater — Solution

## Flag
`Securinets{U_4r3_A_Ch3473r}`

## Solve Path
1. Launch the game and start the fight
2. Open Cheat Engine, attach to the Godot process
3. Scan for `100` (player HP), take a hit, scan for new value — narrow to 1-2 addresses
4. Browse nearby memory: `hp` (+0), `max_hp` (+8), `atk` (+16), `defense` (+24), `godmode` (+32)
5. Set `atk` to 999 and `hp` to 99999
6. Attack the boss — each hit deals 996 damage, boss dies instantly
7. Flag appears as letter sprites on the win screen

## Alternative: Konami Code
During the fight: UP UP DOWN DOWN LEFT RIGHT LEFT RIGHT B A
Sets godmode=1 and atk=999 automatically.

## Why Normal Play is Impossible
- Player deals 12 dmg/hit, boss regens 16 HP/sec
- Player dies in ~15 seconds, boss needs ~36 seconds to kill
- Boss enrages below 50% HP — even perfect play gets boss to ~37% before you die
