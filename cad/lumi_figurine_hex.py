from build123d import *
import math

# ============================================================
# Parametric Lumi Figurine on Stepped Hex Base (mm)
# Print-ready watertight single-body B-Rep solid (~78 mm tall)
# ============================================================
BASE_R = 28.0
BASE_H1 = 4.6
BASE_R2 = 25.0
BASE_H2 = 3.4
BASE_TOP_Z = BASE_H1 + BASE_H2  # 8.0 mm

def loft_rings(sections):
    """Create a smooth watertight Solid by lofting closed elliptical wires."""
    wires = []
    for cx, cy, cz, rx, ry, rot_x, rot_y in sections:
        p = Plane(origin=(cx, cy, cz), x_dir=(1, 0, 0), z_dir=(0, 0, 1))
        if rot_x or rot_y:
            p = p.rotated((rot_x, rot_y, 0))
        with BuildSketch(p) as sk:
            Ellipse(rx, ry)
        w = sk.sketch.faces()[0].outer_wire()
        wires.append(w)
    return Solid.make_loft(wires, ruled=False)

def fuse_all(items, label="group"):
    acc = items[0]
    if isinstance(acc, (list, tuple)):
        acc = acc[0]
    for idx, it in enumerate(items[1:], 1):
        try:
            nxt = acc.fuse(it)
            # Ensure we didn't silently shrink volume
            if nxt.volume >= acc.volume * 0.99:
                acc = nxt
            else:
                print(f"WARN {label}[{idx}] shrank vol {acc.volume:.1f} -> {nxt.volume:.1f}")
        except Exception as e:
            print(f"WARN {label}[{idx}] fuse failed: {e}")
    return acc

def make_base():
    with BuildPart() as b:
        with BuildSketch(Plane.XY):
            RegularPolygon(radius=BASE_R, side_count=6, rotation=0)
        extrude(amount=BASE_H1)
        with BuildSketch(Plane.XY.offset(BASE_H1)):
            RegularPolygon(radius=BASE_R2, side_count=6, rotation=0)
        extrude(amount=BASE_H2)
        upper_edges = b.edges().filter_by(lambda e: abs(e.center().Z - BASE_TOP_Z) < 0.05)
        if upper_edges:
            chamfer(upper_edges, length=0.9)
        with BuildSketch(Plane.XY.offset(BASE_TOP_Z)):
            RegularPolygon(radius=22.4, side_count=6, rotation=0)
            RegularPolygon(radius=20.6, side_count=6, rotation=0, mode=Mode.SUBTRACT)
        extrude(amount=-0.9, mode=Mode.SUBTRACT)
    return b.part.solid()

def make_rounded_plate(wx, wy, wz, rad):
    with BuildPart() as tmp:
        Box(wx, wy, wz)
        fillet(tmp.edges().filter_by(Axis.Y), radius=rad)
    return tmp.part.solid()

def make_brow(wx, wy, wz, rad):
    with BuildPart() as tmp:
        Box(wx, wy, wz)
        fillet(tmp.edges(), radius=rad)
    return tmp.part.solid()

def make_wing(side=1):
    pts = [
        (side * 6.5, 29.0),
        (side * 12.0, 41.0),
        (side * 22.0, 52.0),
        (side * 33.5, 58.0),
        (side * 35.0, 49.0),
        (side * 28.0, 45.0),
        (side * 26.5, 36.0),
        (side * 20.5, 33.5),
        (side * 17.5, 25.0),
        (side * 12.0, 23.0),
        (side * 7.0, 21.0),
    ]
    plane = Plane(origin=(0, 4.5, 0), x_dir=(1, 0, 0), z_dir=(0, -1, 0))
    with BuildSketch(plane) as sk:
        Polygon(*pts, align=None)
    web = extrude(sk.sketch, amount=1.35, both=True).solid()
    web = web.moved(Location((0, 0, 0), (0, 0, -side * 16)))

    shapes = [web]
    ribs = [
        [(side * 6.5, 29.0), (side * 13.0, 41.5), (side * 22.0, 52.0), (side * 33.5, 58.0)],
        [(side * 21.0, 49.5), (side * 28.0, 45.0)],
        [(side * 18.0, 44.5), (side * 26.5, 36.0)],
        [(side * 14.5, 38.0), (side * 17.5, 25.0)],
    ]
    for idx, rpts in enumerate(ribs):
        rad = 2.1 if idx == 0 else 1.35
        for i in range(len(rpts) - 1):
            x0, z0 = rpts[i]
            x1, z1 = rpts[i + 1]
            dx, dz = x1 - x0, z1 - z0
            L = math.hypot(dx, dz)
            mid = ((x0 + x1) * 0.5, 4.5, (z0 + z1) * 0.5)
            c = Solid.make_cylinder(rad * (0.92 ** i), L + 1.2)
            c = c.moved(Location((0, 0, -(L + 1.2) * 0.5)))
            ang = math.degrees(math.atan2(dx, dz))
            c = c.moved(Location(mid, (0, ang, 0)))
            c = c.moved(Location((0, 0, 0), (0, 0, -side * 16)))
            shapes.append(c)

    wrist_x, wrist_z = side * 22.0, 52.0
    claw = Solid.make_cone(1.9, 0.4, 5.5)
    claw = claw.moved(Location((wrist_x, 4.5, wrist_z), (-15, side * 12, 0)))
    claw = claw.moved(Location((0, 0, 0), (0, 0, -side * 16)))
    shapes.append(claw)

    return fuse_all(shapes, f"wing_{side}")

named = []

# 1. Stepped Hexagonal Base
base = make_base()
named.append(("base", base))

# 2. Seated Dragon Torso
torso = loft_rings([
    (0.0,  1.5,  7.0, 10.5,  9.5,  0, 0),
    (0.0,  1.2, 13.5, 12.2, 11.2, -3, 0),
    (0.0,  0.6, 22.0, 11.2, 10.2, -5, 0),
    (0.0,  0.0, 30.5,  9.2,  8.6, -4, 0),
    (0.0, -0.5, 37.2,  7.2,  6.9, -2, 0),
])
named.append(("torso", torso))

# Belly armor plates
for i, (bz, brx, bhz) in enumerate([(14.0, 7.8, 3.0), (19.0, 8.2, 3.1), (24.2, 7.4, 2.9)]):
    plate = make_rounded_plate(brx * 1.45, 4.2, bhz, 0.9)
    named.append((f"belly_{i}", plate.moved(Location((0.0, -8.8 + i * 0.35, bz), (8, 0, 0)))))

# 3. Hind Legs & Paws
for side in (-1, 1):
    thigh = loft_rings([
        (side * 9.5,  1.5,  7.2, 5.2, 6.2, 0, 0),
        (side * 9.8,  1.0, 14.5, 5.8, 6.6, 0, 0),
        (side * 8.6,  1.2, 19.5, 4.2, 4.8, 0, 0),
    ])
    named.append((f"thigh_{side}", thigh))
    paw = Solid.make_cylinder(4.8, 5.2).moved(Location((side * 9.5, -5.2, BASE_TOP_Z - 0.6)))
    named.append((f"paw_{side}", paw))
    for tx in (-2.3, 0.0, 2.3):
        named.append((f"toe_{side}_{tx}", Solid.make_sphere(1.6).moved(Location((side * 9.5 + tx, -9.2, BASE_TOP_Z + 1.5)))))

# 4. Playful Raised Arms / Front Paws
for side in (-1, 1):
    arm = loft_rings([
        (side * 7.2, -1.2, 29.0, 3.5, 3.5, 0, 0),
        (side * 12.0, -4.8, 32.8, 3.2, 3.2, 0, 0),
        (side * 14.5, -8.6, 36.8, 3.0, 3.0, 0, 0),
    ])
    named.append((f"arm_{side}", arm))
    named.append((f"hand_{side}", Solid.make_sphere(3.3).moved(Location((side * 14.5, -8.6, 36.8)))))
    for tx, tz in [(-1.3, 1.5), (0.0, 2.1), (1.3, 1.5)]:
        named.append((f"claw_{side}_{tx}", Solid.make_sphere(1.1).moved(Location((side * 14.5 + tx * side, -11.0, 37.0 + tz)))))

# 5. Expressive Dragon Head
head = loft_rings([
    (0.0, -0.6, 35.8,  7.0,  6.6, 0, 0),
    (0.0, -1.2, 41.0, 10.8,  9.9, 0, 0),
    (0.0, -1.4, 47.0, 12.5, 11.5, 0, 0),
    (0.0, -1.0, 53.0, 10.8,  9.8, 0, 0),
    (0.0, -0.4, 57.6,  7.0,  6.6, 0, 0),
    (0.0,  0.0, 59.8,  3.2,  3.0, 0, 0),
])
named.append(("head", head))

snout = loft_rings([
    (0.0,  -8.2, 44.5, 6.2, 4.2, 0, 0),
    (0.0, -12.6, 44.8, 5.2, 3.6, 0, 0),
    (0.0, -14.8, 45.2, 3.4, 2.4, 0, 0),
])
named.append(("snout", snout))
for side in (-1, 1):
    named.append((f"nostril_{side}", Solid.make_sphere(1.1).moved(Location((side * 1.9, -14.1, 46.2)))))

# Sculpted eyes + brow ridges
for side in (-1, 1):
    named.append((f"eye_{side}", Solid.make_sphere(3.2).moved(Location((side * 6.0, -9.6, 49.4)))))
    brow = make_brow(5.0, 2.5, 1.8, 0.55)
    named.append((f"brow_{side}", brow.moved(Location((side * 6.0, -9.8, 52.8), (0, -side * 16, 0)))))

# Cheek fluff tufts
for side in (-1, 1):
    for i, (cz, ang_y, l_cone) in enumerate([(44.2, 80, 6.8), (47.4, 68, 7.6), (50.8, 56, 6.2)]):
        tuft = Solid.make_cone(2.2, 0.4, l_cone).moved(Location((side * 11.4, -0.8 + i * 0.4, cz), (8, side * ang_y, 0)))
        named.append((f"cheek_{side}_{i}", tuft))

# 6. Paired Curved Horns
for side in (-1, 1):
    horn = loft_rings([
        (side * 5.6, 0.2, 54.6, 2.9, 2.9, 0, 0),
        (side * 7.4, 1.8, 60.5, 2.3, 2.3, 0, 0),
        (side * 9.0, 3.8, 66.2, 1.65, 1.65, 0, 0),
        (side * 9.6, 5.6, 71.2, 0.95, 0.95, 0, 0),
        (side * 9.2, 6.5, 74.2, 0.45, 0.45, 0, 0),
    ])
    named.append((f"horn_{side}", horn))

# 7. Dorsal Head & Neck Crest Spines
for idx, (cx, cy, cz, r, h, rx) in enumerate([
    (0.0, 1.8, 57.2, 1.9, 5.4, -25),
    (0.0, 5.2, 53.0, 2.0, 5.8, -42),
    (0.0, 8.2, 47.0, 2.1, 5.6, -58),
    (0.0, 9.2, 40.0, 1.9, 4.8, -68),
]):
    named.append((f"crest_{idx}", Solid.make_cone(r, 0.4, h).moved(Location((cx, cy, cz), (rx, 0, 0)))))

# 8. Sweeping Curled Tail + Flame Tuft
tail = loft_rings([
    ( 0.0,  8.0, 11.2, 4.8, 4.4, 0, 0),
    ( 5.5, 13.5, 10.6, 4.1, 3.8, 0, 0),
    (12.2, 15.0, 11.2, 3.4, 3.2, 0, 0),
    (17.8, 12.2, 13.2, 2.8, 2.6, 0, 0),
    (20.6,  6.5, 16.5, 2.3, 2.2, 0, 0),
    (20.2,  0.8, 21.0, 1.9, 1.8, 0, 0),
    (18.0, -3.0, 26.2, 1.4, 1.4, 0, 0),
])
named.append(("tail", tail))
named.append(("tail_tuft", Solid.make_cone(2.8, 0.45, 7.2).moved(Location((17.0, -4.0, 28.4), (-25, -22, 0)))))

# 9. Symmetric Harmonic Dragon Wings
named.append(("wing_r", make_wing(side=1)))
named.append(("wing_l", make_wing(side=-1)))

print(f"Total sub-solids: {len(named)}")
for nm, s in named:
    if s.volume <= 0.1 or not s.is_valid:
        print(f"BAD {nm}: vol={s.volume:.2f} valid={s.is_valid}")

# Fuse sequentially with volume telemetry
acc = named[0][1]
for nm, s in named[1:]:
    nxt = acc.fuse(s)
    if isinstance(nxt, Compound):
        nxt_solids = nxt.solids()
        print(f"COMPOUND after {nm}: {len(nxt_solids)} solids, vols={[round(x.volume,1) for x in nxt_solids]}")
    acc = nxt

part = acc
print(f"FINAL: vol={part.volume:.1f} solids={len(part.solids())} valid={part.is_valid}")
