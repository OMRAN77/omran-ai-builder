"""كم يبعد كلّ سطر عربيّ عن سطره الإنجليزيّ نفسه في كلّ إطار أثناء السحب، وكم صفًّا بقي بلا ترجمة؟
follow.py <الاسم> <أكبر وسيط بالبكسل> <أقلّ نسبة مغطّاة> <السجلّ>"""
import bisect, sys

def places(s):
    out = {}
    for p in s.strip().split(";"):
        if "=" in p:
            k, v = p.rsplit("=", 1)
            out.setdefault(k, []).append(float(v))
    return out

name, limit, least = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
pos, rows, draw = [], [], []
for l in open(sys.argv[4], encoding="utf-8"):
    p = l.rstrip("\n").split(" ", 2)
    if len(p) < 3: continue
    if p[0] == "pos": pos.append((int(p[1]), float(p[2])))
    elif p[0] == "rows": rows.append((int(p[1]), places(p[2])))
    elif p[0] == "draw": draw.append((int(p[1]), places(p[2])))
for a in (pos, rows, draw): a.sort(key=lambda x: x[0])
if min(len(pos), len(rows), len(draw)) < 20: print(name, "too few frames", len(pos), len(rows), len(draw)); sys.exit(1)
T = [t for t, _ in pos]; where = lambda t: pos[max(0, bisect.bisect_right(T, t) - 1)][1]
R = [t for t, _ in rows]
near = lambda y, ys: min((v - y for v in ys), key=abs)
still, moving = [], []
for t, d in draw:
    i = bisect.bisect_right(R, t) - 1
    if i < 0: continue
    v = abs(where(t + 20) - where(t - 20))
    gaps = [(k, near(y, d[k]) if k in d else None) for k, ys in rows[i][1].items() for y in ys]
    if v > 2: moving.append((t, v * 25, gaps))
    else: still += [g for _, g in gaps if g is not None]
still.sort(); c = still[len(still) // 2] if still else 0   # الحروف لا تبدأ من رأس عنصرها
err, bare, total = [], {}, 0
for t, v, gaps in moving:
    for k, g in gaps:
        total += 1
        if g is None or abs(g - c) > 150: bare[k] = bare.get(k, 0) + 1
        else: err.append(abs(g - c))
err.sort(); speed = sorted(v for _, v, _ in moving)
covered = 100 - 100 * sum(bare.values()) / max(1, total)
mid, most = err[len(err) // 2], err[len(err) * 9 // 10]
print(f"{name}: {len(moving)} moving frames at {speed[len(speed)//2]:.0f} px/s, each line off its own row by median {mid:.0f}px, 90% under {most:.0f}px, {covered:.0f}% of rows stayed Arabic")
if bare: print("   left in English:", ", ".join(f"{k} x{n}" for k, n in sorted(bare.items(), key=lambda x: -x[1])[:6]))
sys.exit(mid > limit or most > limit * 4 or covered < least)
