# Lumi Parametric 3D CAD Model

Verified parametric 3D CAD model of **Lumi**, built with zero-license open-source tooling (`build123d==0.12.0` + `cadquery-ocp==7.9.3.1.1`).

## Files

| File | Description | Size |
| --- | --- | ---: |
| [`lumi_figurine_hex.py`](./lumi_figurine_hex.py) | Parametric `build123d` source script | 9,533 bytes |
| [`lumi_figurine_hex.step`](./lumi_figurine_hex.step) | Neutral B-Rep solid model (STEP) | 3,063,707 bytes |
| [`lumi_figurine_hex.stl`](./lumi_figurine_hex.stl) | Watertight manifold triangle mesh (STL) | 3,641,984 bytes |
| [`lumi_figurine_hex.svg`](./lumi_figurine_hex.svg) | Technical vector drawing (SVG) | 23,704 bytes |

## Verified Metrology (`gemcad_check_step`)

- **Dimensions:** `70.51 × 48.50 × 74.37 mm`
- **Volume:** `36,806.45 mm³`
- **Surface area:** `12,571.62 mm²`
- **B-Rep topology:** `1` valid solid, `1` closed shell, `0` open shells, `228` faces (`brep_healed_via_shapefix: false`)
- **STL mesh:** `72,838` triangles, watertight & manifold (`boundary_half_edges: 0`, `non_manifold_half_edges: 0`)
- **Toolchain:** `build123d==0.12.0` + `cadquery-ocp==7.9.3.1.1`
