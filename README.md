# Leafire · Twinjet cart V3

**V2 Ø112 lid, disk and `plate-seal.svg` template obsolete.** The integral Ø148 flange could not pass through that opening. Use the new Ø150 opening and cut two `plate-seal-v3.svg` gaskets. The 26 printable STLs are unchanged.

**Fit study, not a validated machine.** Each blower has its own short socket, cone and swept side port. Air from the two ports joins one 4 in leaf path at successive stations. Neither blower feeds the other blower’s intake. Two ejectors in series do not guarantee more suction. The animation is a routing diagram, not CFD, a performance prediction or proof of containment.

## Run and inspect

With Node 22.12+ or 24, run `npm ci` then `npm run dev`. Open the printed local URL. The repo also includes the [cart guide](public/guide/index.html), [bench](public/line/index.html) and [legacy file audit](public/audit/index.html). The portable [cart archive](artifacts/leafire-cart.zip) contains the editable cart project, guide, 26 STLs, 11 seal patterns, BOM, mesh manifest and dry-slice results. The other companion pages are in the repository.

- Orbit by dragging, pan with the right button and zoom with the wheel or pinch. Hover for the BOM number or double-click a component to isolate it in **Individual Parts**. **Layers** toggles groups, the 12 in grid and animated paths. The frame button resets the camera and restores hidden layers.
- **Jet joints** sections both sockets and barrel at the nozzle centerline. Explode to separate the tool, liner, band, collar and seal. **Service** shows the 180 mm slide-out direction of each XC8.0 and the detachable split union. After isolation and support, remove the union and lift the lid module clear before removing the insert. This view is a clearance illustration, not a rigging plan.
- **Cyclone** separates all 15 printed pieces from their gaskets, locating pins and fasteners. Select **Assemble sections** to see the stack. The full-size roof is a panel, not a print. Do not mix legacy fitting sets or lid templates.
- Cyan = blower streams; white = draft and return air; amber = leaves. Scrub or pause the 16 s loop. Arrows draw over opaque walls for legibility. The cutaway planes are display effects, not fabrication cuts.

### Workshop menus

Open the following paths on the running site. Use the left list (expand the count on phones) to search names, sizes or BOM numbers. Select **On cart** for context, or **Drawing** to inspect a sheet. Item URLs are shareable. The CSV button exports the whole selected schedule, not just filtered rows.

| View | Cart ZIP | Interpretation |
| --- | --- | --- |
| `/?shop=parts` | `bom.csv` | All 147 display groups plus the loose fit gauge. Dimensions are world-aligned mm. Linked schedules give physical quantities, not a cumulative total per model ID. |
| `/?shop=print` | `to-print.csv`, `stl/` | One row per actual STL, gauge first. Recenter and reslice individually. Dry-run filament lengths are not spool weights. |
| `/?shop=make` | `to-make.csv`, `drawings/`, `gaskets/` | Wood cut list, dimensioned A3 views (do not scale), 1:1 seal profiles, fitted components and specialist metal work. Two plenum wall pairs share model 041. |
| `/?shop=buy` | `to-buy.csv` | Aggregate orders for one modeled wagon, including stock and proposed fasteners. Supplier links are examples, not confirmed inventory. Count each line once; don't also order each visual subcomponent. |

`cad/schedule.js` and `cad/wood.js` generate these tables and `schedule.json` against the model. A **related site only** entry such as screws for timber shows the attachment site, not invented screw geometry. Non-cart scopes distinguish the gauge, spares, trial equipment, tools and optional mill. The passive spool replaces the mill for clean-air trials. DIY chassis alternatives and the Line bench are not in the wagon totals. Wood joint quantities are estimating allowances, not an engineered fastening schedule: no load rating, exact field drill pattern, support-frame design, qualified rotor, protection circuit or safe pressure limit is supplied.

## Fabrication model

`cad/layout.js` holds the shared datums. `npm run model` uses Manifold solids to generate `public/model/parts.json`, `bom.csv`, printable STL and reference geometry. The Three.js viewer loads the exact printable files included in the ZIP, in assembly coordinates (mm, Z up); it does not redraw substitutes. One BOM row is one visual item; some reference items group repeated fasteners, spokes or ribs. Envelopes are world-aligned, **not** stock cut lengths. The parts list is not a procurement or safety release.

The 26 files are **25 installed pieces plus one gauge**. Print one of each for a mock-up. Use the matching numbers in the viewer and CSV. Reference items include off-the-shelf parts, cut wood, metal shield and machined parts, seals, clamps and tools; they are not printable substitutes.

| Original Twinjet cart files | Replacement / disposition |
| --- | --- |
| `barrel_upstream`, `barrel_downstream`, `jet_cone` | 046–047 integral R75 curved branches, 048 hose adapter; cone integrated into each socket 065/080. |
| `collar_{66,70,74,78}_{a,b}`, `liner_{66,70,74,78}`, `fit_gauge` | 065/080 housing sockets with separate elastomer shims and bands; 148 test ring. No long nozzle. Obsolete narrow-end sizes are not interchangeable. |
| `path_gasket`, `jet_gasket`, `purge_coupling` | Split sleeves and bands replace mismatched bolt circles. No powered reverse-purge adapter; isolate and remove obstructions with the machine stopped. |
| `rock_sump`, `sump_cap`, `mulcher_top`, `mulcher_bottom`, `motor_clamp`, `flail_rotor` | Metal chamber with integral sump, removable cap, bolted cover and clamp, motor and slotted rotor shown as reference geometry only. Do not print powered containment or a rotor. |
| `cyclone_barrel`, `cyclone_cone`, `cyclone_cap`, `lid_plate` | 031–034 inlet course, 015–018 and 023–026 cone, 037 finder, 007/008 through-spout and foot. One plywood roof/plenum base. No discharge reducer. |
| `wand_mouth`, `blower_saddle`, `handle_clamp`, `tote_clip`, `filter_corner` | 142 shoe, 069/084 saddles, 138/139 cradles. Wagon handle replaces EMT clamps. Size bin restraints and plywood box retention from measured parts, not legacy clips/corners. |

The other ten legacy STLs belong to the bench/depositor; see the Line page. This is a replacement for the [original archive](https://cosmic-zenith-jade-zippy.grok.me/models/tinderworks-twinjet.zip), not a claim that 44 files make a working system.

### Print checks

1. Start with `test-collar.stl`: circular 115.00 mm ID × 125 OD × 12 high. Measure the discharged, battery-free tool at several angles with the detachable tube removed. The 114.30 mm OD, 30 mm engagement, 0.35 mm radial liner allowance and all latch clearances are provisional. Check both casings, printer shrinkage and liner compression. Do not force the ring over latches. Change `socketR` and `fit` before regenerating as necessary.
2. `npm test` rebuilds, reimports each binary STL, checks positive volume, one connected solid, oppositely paired edges, print bounds and archive equality. It checks all nominal part pairs (>0.01 mm³ overlap fails), Ø70 swept probes through both exported jets, Ø101 main clearance, shaft/clamp, filter, bin, battery sweep, intake, steering and path centerlines. These are numerical checks, not production tolerances.
3. With PrusaSlicer CLI installed, run `python3 tests/slice.py` after model generation, then `npm run model -- --archive`. `validation.json` records profile, SHA-256, extents, layer count, filament and stderr for each actual print. Reuses only matching file hashes, slicer version and profile. No machine G-code is distributed.
4. Dry run: PrusaSlicer 2.7.2, generic 220 × 220 × 220 mm FFF envelope; one STL at a time, supplied Z up, recentered at 110/110, dropped to bed without rotation, 0.6 mm nozzle, 0.28 mm layers including first, four perimeters, 30% gyroid, automatic supports, no skirt. Largest footprint 204 × 204 mm; tallest print 205 mm. A slicing pass means positive toolpaths only. Review internal supports, bridges, wall thickness, adhesion, nozzle clearances, material settings and temperatures on your printer. Horizontal ducts and sockets in particular may trap supports; compare standing them on flat ends and reslice. Never leave support debris in a bore.
5. Check key and pin fit on coupons, remove all support from pilot recesses and passages, then dry-fit before cutting sheet seals. See below for the assembly order. Strength under pressure, vibration or impact is not validated.
6. `npm run build`, `npx vite preview`, then `npm run test:browser` in another terminal (Chrome installed) exercise the full repository, navigation, local resources, animation, part downloads, hover, mobile, orbit and service views.

### Cyclone joints and servicing

1. Print `spout-high` with its integral Ø204 foot and `spout-low`. Pass the upper tube’s Ø148 lower flange through the Ø150 cut from above. Stack from below: 12 mm assumed lid, 2 mm seal in a Ø204 underside rebate in the 18 mm disk (16 mm wood left), 2 mm seal, 10 mm foot. Fit the lower extension **below** the lid. Match eight M8×60 fasteners to Ø8.6 holes on a Ø178 circle through the 42 mm grip. Use bonded Ø24 sealing washers under the nuts and seal exposed wood. Nominal 27 mm radial land (~14,549 mm² net per gasket), hole edge ligaments 9.7 / 8.7 mm, washer margins only 2 / 1 mm to opening / foot edge. Verify actual seal compression, flatness, washer support, edge distances, pull-through and leakage. Contact in CAD does not qualify these joints or establish a pressure rating.
2. Assemble each set of four quadrants as a ring: lower cone, upper cone, then inlet. Put the `scroll-3` inlet toward the riser. The 12 radial joints each take a profiled sheet seal, two removable Ø5 × 14 locating pins and three M5 × 25 bolts with nuts (24 pins, 36 bolts). Compress evenly in a fixture, check roundness and pin removal access. Bolt and pin holes are Ø5.6 and Ø5.4 respectively.
3. Each horizontal interface uses an annular pilot 4 mm tall and 4 mm wide, passing through the 2 mm seal plane into a 2.4 mm deep recess with 0.4 mm radial relief. Fit the continuous ring gasket outside the pilot. Bolt the two spouts and three courses together with 8 M5 × 25 bolts and nuts per joint, 32 total. The roof takes another 8 M5 × 20 into blind inserts. Check insert engagement and strength. Do not bore through the roof.
4. Match `gaskets/` SVGs to BOM numbers. Each side pattern (`*-seals.svg`) requires four copies, `plate-seal-v3.svg` two, each other pattern one (21 pieces). Cut at 1:1 in mm, allowing for tool kerf. These are **compressed** profiles, not specified free sheet stock: 2 mm at the joints and finder, 4 mm at the filter. Confirm compression, tolerance and seal continuity where strips meet rings; leak-test before introducing debris.
5. The roof is 530 × 530 × 18 mm sealed plywood. Seat the one-piece Ø120 ID finder through its gasket, then fit the plenum and 20 × 20 × 2 in panel with a continuous seal. Independently support the head. Isolate power, relieve pressure, support both halves and remove the split band/sleeve before lifting. Service by unbolting the affected course, extracting pins and replacing seals. Do not operate if the can, lid, supports, retention or pressure relief have not been qualified.

### Interface and stability limits

- The 49 × 24½ in wagon has short 38 × 89 mm uprights and a braced shelf. The 390 mm rail lowers the pack/tool assembly 810 mm relative to the inlet. The 76° pair has 187 mm pitch and about 32 mm nominal casing clearance before ribs. R75 sweeps turn the 70.866 mm bores to 24° at the barrel, with no internal obstruction. The ideal axial fraction at equal exit speed rises from cos 35° ≈ 82% to cos 24° ≈ 91%; actual turning losses and entrainment are unknown.
- The 2½ in hose is upstream only. A full 4 in ID path from barrel through both R120 bends to the tangential entry has 2.56 times the prior riser area. Lower velocity at equal flow reduces velocity-dependent losses but may let material settle. The 480 mm square filter opening is 2.94 times the previous area. Test inward pickup velocity, negative static pressure, receiver pressure and filter drop on a suitable rated clean-air rig before any leaf trial. See the guide. Neither a 4 in pipe nor larger media guarantees adequate pressure or safe dust control.
- The upper split sleeve spans X211–243 on equal 109.6 mm ODs. Ø5 shaft through Ø6 cover; four Ø4.6 clamp holes allow M4×20 through 6+5 mm plus nut. Four M4×16 perimeter screws represent tapped metal, not through-bolts. Check actual wall, thread engagement, shaft length, line retention and guards before any physical work.
- The Ø440 base ring sits within the deck. Model wheel contacts span X −319…562 and Y ±275. The guard projects 289.3 mm past the bed; the first saddle sits on the braced 274.4 mm cantilever. A position check alone cannot establish stability. Weigh all four corners empty/full on level ground, check actual steering and hose pull at adverse angles and verify restraint, tipping and braking margins before moving. No dynamic stability, load, seal, noise, dust, motor, electrical or safety tests have been performed.
- The RCP2610WHI / FG261000WHT white inner can rests on the outer floor; its rim sits 50 mm above the spout tip. These are illustrative profiles, not OEM drawings. Nominal planar contact assumes seals. Lid lift, gasket compression, external separator bracing, real clamp hardware, spring return, final fasteners, wiring and isolation are engineering work still required. Never lock triggers on, run exposed rotating parts, or rely on a thin plastic lid as structural support.
