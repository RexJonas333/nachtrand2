"""Prüft die Logik der Hafenstadt (Region 2) auf dem Zellraster, ohne Browser.
Liest die Karte aus src/regions/layouts.js (R2.city.rows), simuliert Gehen, Fallen, Faltboot und die drei Glocken.
Ausgabe: welche Gezeiten-Kombinationen den Weg zum Seekartenamt öffnen, ob alle Glocken erreichbar sind,
und ob ein Zustand existiert, aus dem man ohne Muschelhorn nicht mehr zum Steg zurückkommt (nur Hinweis)."""
import re, sys, itertools
from collections import deque
src = open('src/regions/layouts.js', encoding='utf8').read()
blk = src[src.index('R2 = {'):]
rows = re.findall(r"'([^']{30})'", blk[blk.index('rows:'):blk.index(']', blk.index('rows:'))])
assert len(rows) == 25, len(rows)
LV = {'F': 0.6, 'C': 1.6, 'L': 3.4, 'H': 5.2}
TIDE = {'ebb': 1.3, 'flood': 4.0}
RAMP = {'n': (0, 'C', 'L'), 'e': (1, 'C', 'L'), 's': (2, 'C', 'L'), 'w': (3, 'C', 'L'), '1': (0, 'L', 'H'), '2': (1, 'L', 'H'), '3': (2, 'L', 'H'), '4': (3, 'L', 'H'),
        '5': (0, 'C', 'H'), '6': (1, 'C', 'H'), '7': (2, 'C', 'H'), '8': (3, 'C', 'H')}
DIRS = [(0, -1), (1, 0), (0, 1), (-1, 0)]
BASE = {'H': 'H', 'B': 'H', 'K': 'H', 'L': 'L', 'C': 'C', 'P': 'C', 'U': 'C', 'Y': 'C', 'F': 'F', 'Z': 'H'}
SOLID = set('WAX.')
OVR = {(12, 18): 'A', (13, 18): 'A', (14, 18): 'A'}
def quarter(c, r): return OVR.get((c, r)) or ('A' if c <= 11 else ('C' if r <= 12 else 'B'))
def t(c, r): return rows[r][c] if 0 <= r < 25 and 0 <= c < 30 else '.'
def water_cap(ch): return ch in 'CPUYFL' or ch in RAMP
def edge_h(c, r, d):
    """Höhe der Zelle an ihrer Kante in Richtung d"""
    ch = t(c, r)
    if ch in RAMP:
        rd, lo, hi = RAMP[ch]
        if d == rd: return LV[hi]
        if d == (rd + 2) % 4: return LV[lo]
        return LV[lo]          # Seitenkante: unteres Ende
    return LV[BASE[ch]]
def low_h(c, r):
    ch = t(c, r)
    return LV[RAMP[ch][1]] if ch in RAMP else LV[BASE[ch]]
def high_h(c, r):
    ch = t(c, r)
    return LV[RAMP[ch][2]] if ch in RAMP else LV[BASE[ch]]
def flooded(c, r, lv):
    ch = t(c, r)
    if not water_cap(ch): return False
    return high_h(c, r) < lv - 0.5     # auch das obere Ende steht in der Tinte
BELLS = {'A': (8, 21), 'B': (14, 22), 'C': (17, 11)}
CRANE_BELL = (27, 21)
START = (4, 24)
SLIPS = [(10, 21), (18, 22)]
JETTIES = {(23, 6): (23, 7)}     # Anleger am Seekartenamt: von hier lässt sich das Boot auch zu Wasser lassen
AMT_DOOR = (23, 6)
def walk_moves(c, r, lv):
    for d, (dx, dy) in enumerate(DIRS):
        n = (c + dx, r + dy); ch = t(*n)
        if ch in SOLID: continue
        if flooded(*n, lv[quarter(*n)]): continue
        a, b = edge_h(c, r, d), edge_h(n[0], n[1], (d + 2) % 4)
        cur = t(c, r)
        # Seitlich auf eine Treppe nur von oben (Geländer)
        if ch in RAMP and RAMP[ch][0] % 2 != d % 2 and a < high_h(*n) - 0.3: continue
        if cur in RAMP and RAMP[cur][0] % 2 != d % 2 and b > a: continue
        if b <= a + 1.4: yield n
def boat_ok(c, r, lv):
    ch = t(c, r)
    if not water_cap(ch) or ch == 'U': return False
    L = lv[quarter(c, r)]
    if ch == 'Y' and L + 1.8 > 4.7: return False
    return L - low_h(c, r) >= 0.4
def boat_moves(c, r, lv):
    for dx, dy in DIRS:
        n = (c + dx, r + dy)
        if not boat_ok(*n, lv): continue
        if quarter(*n) != quarter(c, r) and lv[quarter(*n)] != lv[quarter(c, r)]: continue
        yield n
def landings(c, r, lv):
    L = lv[quarter(c, r)]
    for dx, dy in DIRS:
        n = (c + dx, r + dy); ch = t(*n)
        if ch in SOLID or flooded(*n, lv[quarter(*n)]): continue
        h = high_h(*n)
        if quarter(*n) != quarter(c, r): continue      # Zollgitter
        if L - 0.2 <= h <= L + 1.7 and not (water_cap(ch) and lv[quarter(*n)] > low_h(*n)): yield n
def step(state, boat=True):
    """Nachfolgezustände. state = (Modus, c, r, Boot, tA, tB, tC); Boot ist 'tasche' oder (c, r) des vertäuten Boots."""
    mode, c, r, bp, *td = state
    lv = {k: TIDE[v] for k, v in zip('ABC', td)}
    out = []
    if mode == 'walk':
        for n in walk_moves(c, r, lv): out.append(('walk', *n, bp, *td))
        for k, pos in BELLS.items():
            if (c, r) == pos:
                i = 'ABC'.index(k); t2 = list(td); t2[i] = 'flood' if td[i] == 'ebb' else 'ebb'; out.append(('walk', c, r, bp, *t2))
        if boat and bp != 'tasche':
            # vertäutes Boot: einsteigen, wenn es schwimmt und man daneben steht; falten von daneben
            if abs(bp[0] - c) + abs(bp[1] - r) <= 1:
                out.append(('walk', c, r, 'tasche', *td))
                if boat_ok(*bp, lv) and (c, r) in set(landings(*bp, lv)): out.append(('boat', *bp, bp, *td))
        if boat and bp == 'tasche' and (c, r) in SLIPS:
            ch = t(c, r); d = RAMP[ch][0]; dx, dy = DIRS[(d + 2) % 4]; foot = (c + dx, r + dy)
            if boat_ok(*foot, lv): out.append(('boat', *foot, foot, *td))
        if boat and bp == 'tasche' and (c, r) in JETTIES:
            foot = JETTIES[(c, r)]
            if boat_ok(*foot, lv): out.append(('boat', *foot, foot, *td))
    else:
        for n in boat_moves(c, r, lv): out.append(('boat', *n, n, *td))
        for n in landings(c, r, lv): out.append(('walk', *n, (c, r), *td))
    return out
def search(start_tides, boat=True, start=None):
    s0 = start or ('walk', *START, 'tasche', *start_tides)
    seen = {s0}; q = deque([s0])
    while q:
        for n in step(q.popleft(), boat):
            if n not in seen: seen.add(n); q.append(n)
    return seen
init = ('flood', 'ebb', 'ebb')
R = search(init)
amt = sorted({s[4:] for s in R if s[0] == 'walk' and (s[1], s[2]) == AMT_DOOR})
print('Seekartenamt erreichbar mit Gezeiten (A,B,C):', amt or 'NIE')
for k, pos in BELLS.items(): print(f'Glocke {k} erreichbar:', any(s[0] == 'walk' and (s[1], s[2]) == pos for s in R))
print('Kranglocke erreichbar:', any(s[0] == 'walk' and (s[1], s[2]) == CRANE_BELL for s in R))
# Ohne Boot darf das Amt nie erreichbar sein
print('Amt ohne Boot erreichbar:', any(s[0] == 'walk' and (s[1], s[2]) == AMT_DOOR for s in search(init, boat=False)))
# Jede Glocke einzeln abgeschaltet: dann darf das Amt nicht erreichbar sein (alle drei Glocken nötig)
full_bells = dict(BELLS)
for k in 'ABC':
    BELLS.pop(k)
    ok = any(x[0] == 'walk' and (x[1], x[2]) == AMT_DOOR for x in search(init))
    print(f'Amt erreichbar ohne Glocke {k}:', ok)
    BELLS.update(full_bells)
# Rückweg ohne Muschelhorn: Rückwärtssuche über den gesamten erreichbaren Zustandsgraphen
rev = {}
for x in R:
    for y in step(x):
        rev.setdefault(y, []).append(x)
goal = [x for x in R if x[0] == 'walk' and (x[1], x[2]) == START]
back = set(goal); q = deque(goal)
while q:
    y = q.popleft()
    for x in rev.get(y, []):
        if x not in back: back.add(x); q.append(x)
stuck = [x for x in R if x not in back]
print('Zustände ohne Rückweg zum Stadttor (ohne Horn):', len(stuck), 'von', len(R))
for x in stuck[:12]: print('  ', x)
