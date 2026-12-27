import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

export const WIRE_COLORS = {
  data: 0x22d3ee,    // Cyan: Data buses
  control: 0xf97316, // Orange: Control signals
  clock: 0xa855f7,   // Violet: Clock-Tree
  power: 0xfacc15,   // Yellow: VDD Power
  ground: 0x22c55e,  // Green: GND / VSS
};

export const PC_LEVELS = [
  {
    id: 'level1',
    num: 1,
    titleDe: 'Ebene 1 · PC & Mainboard',
    titleEn: 'Level 1 · PC & Motherboard',
    shortDe: '1 · Mainboard',
    shortEn: '1 · Board',
    camPos: [0.5, 11.5, 15.5],
    target: [0, 0.3, 0],
    descDe: 'Explosionsansicht: Parallele DDR5-Kanäle vs. serielle PCIe-Links (TX± / RX± + CDR).',
    descEn: 'Exploded view: parallel DDR5 channels vs. serial PCIe links (TX± / RX± + CDR).',
    goalDe: 'Verstehen, warum moderne PCs für kurze Distanzen parallele DDR5-Busse, aber für hohe Taktraten & Distanzen serielle PCIe-Punkt-zu-Punkt-Links mit eingebettetem Takt (CDR) nutzen.',
    goalEn: 'Understand why PCs use parallel DDR5 buses at short range, but serial differential PCIe links with embedded clock (CDR) for high speed.',
    whatDe: 'Gelbe/grüne Stränge führen Strom & Masse (12 V / GND) vom Netzteil. Rechts verlaufen 12 parallele cyanfarbene DDR5-Leitungen + ein gemeinsamer violetter Strobe-Takt. Vorne verbinden differentielle Paare (TX+/TX−, RX+/RX−) GPU und NVMe-SSD direkt mit der CPU.',
    whatEn: 'Yellow/green cables deliver power & ground from PSU. On the right, 12 parallel cyan DDR5 traces share one violet clock strobe. At front, serial differential pairs (TX±/RX±) link GPU & NVMe directly to CPU.',
    tryDe: 'Klicke RAM, GPU oder NVMe an und starte unten „A + B Trace“ — beobachte, wie Schritt 1 den Befehl über den parallelen DDR5-Bus holt.',
    tryEn: 'Click RAM, GPU, or NVMe and hit “A + B Trace” below to watch step 1 fetch the instruction over DDR5.',
  },
  {
    id: 'level2',
    num: 2,
    titleDe: 'Ebene 2 · CPU-Package & Pins',
    titleEn: 'Level 2 · CPU Package & Pins',
    shortDe: '2 · Package',
    shortEn: '2 · Package',
    camPos: [4.2, 4.4, 5.2],
    target: [0, 0.6, -0.5],
    descDe: 'Flip-Chip-Substrat, abnehmbarer IHS & ~20 % Power/Ground-Pins („Pin-Paradoxon“).',
    descEn: 'Flip-chip substrate, removable IHS & ~20% power/ground pins (“Pin Paradox”).',
    goalDe: 'Das „Pin-Paradoxon“ lösen: Warum reichen rund 1.700 Kontakte für 20 Milliarden Transistoren — und wozu wird der massive Metalldeckel (IHS) gebraucht?',
    goalEn: 'Resolve the “Pin Paradox”: why ~1,700 contacts suffice for 20 billion transistors — and why the copper heatspreader (IHS) is essential.',
    whatDe: 'Unter dem vernickelten Kupferdeckel (IHS) liegt das grüne Flip-Chip-Substrat. Darunter siehst du die 16×16-Pin-Matrix: Etwa 20 % (Gelb VDD / Grün GND) tragen hohe Ströme (>150 A), während die cyanfarbenen I/O-Pins Daten zeitversetzt/seriell bündeln.',
    whatEn: 'Below the nickel-copper IHS sits the green flip-chip substrate and LGA pin array: ~20% (yellow/green) carry >150 A of power/ground while cyan I/O pins multiplex high-speed traffic.',
    tryDe: 'Klicke links auf „IHS Heatspreader: MONTIERT / ABGENOMMEN“, um den Metalldeckel live anzuheben und den Silizium-Die darunter freizulegen.',
    tryEn: 'Toggle “IHS Heatspreader” on the left to lift the lid live and expose the silicon die underneath.',
  },
  {
    id: 'level3',
    num: 3,
    titleDe: 'Ebene 3 · CPU-Die & Caches',
    titleEn: 'Level 3 · CPU Die & Caches',
    shortDe: '3 · Die/Cache',
    shortEn: '3 · Die/Cache',
    camPos: [0.4, 4.6, 3.6],
    target: [0, 0.55, -0.5],
    descDe: '8 Kerne + L1/L2/L3-Cache (~35 % Fläche), Mesh-Bus & H-Tree-Taktnetz.',
    descEn: '8 cores + L1/L2/L3 cache (~35% area), mesh interconnect & H-tree clock.',
    goalDe: 'Begreifen, warum Caches ein Drittel der Chipfläche beanspruchen (Speicher-Lücke) und warum nie alle Transistoren gleichzeitig mit Vollgas laufen können („Dark Silicon“).',
    goalEn: 'Learn why SRAM caches eat ~35% of die area (memory wall) and why thermal limits force idle cores into “Dark Silicon”.',
    whatDe: '8 CPU-Kerne umrahmen den breiten türkisen L3-Shared-Cache (~35 % Fläche). Der cyanfarbene Mesh-Ring transportiert Daten; das violette H-Tree-Netz verteilt den Takt so, dass alle Kerne möglichst zeitgleich schalten.',
    whatEn: '8 CPU cores flank the wide teal L3 shared cache (~35% area). Cyan mesh carries data; the violet H-tree distributes clock signals with minimal skew.',
    tryDe: 'Aktiviere links „Thermal & Dark-Silicon“: Aktive Kerne glühen rot-orange (P = α·C·V²·f), inaktive Kerne werden über Clock/Power Gating komplett abgedunkelt!',
    tryEn: 'Enable “Thermal & Dark Silicon” on the left: active cores glow hot while idle cores go dark via clock & power gating.',
  },
  {
    id: 'level4',
    num: 4,
    titleDe: 'Ebene 4 · Kern-Mikroarchitektur',
    titleEn: 'Level 4 · Core Microarchitecture',
    shortDe: '4 · Kern',
    shortEn: '4 · Core',
    camPos: [10.8, 6.2, 6.6],
    target: [10.2, 0.8, -0.5],
    descDe: 'Front-End (BPU/PC/Decoder), Back-End (ROB/Scheduler) & Control Unit.',
    descEn: 'Front-end (BPU/PC/Decoder), back-end (ROB/Scheduler) & Control Unit.',
    goalDe: 'Den Unterschied zwischen Datenfluss (Cyan) und Steuerung (Orange) verstehen — und sehen, wie ein moderner Kern Befehle out-of-order vorbereitet, berechnet und geordnet zurückschreibt.',
    goalEn: 'Distinguish dataflow (cyan) from control signals (orange) — and see how modern cores execute out-of-order yet commit in order.',
    whatDe: 'Hinten (Cyan-Rahmen): Front-End (BPU/PC, L1i, Decoder, µop-Cache). Mitte (Violett): Back-End (Allocator, ROB, Scheduler). Vorne (Orange): Datenpfad mit Register File, Control Unit, MUX und 64-Bit-ALU.',
    whatEn: 'Back (cyan frame): Front-end. Middle (violet): Back-end out-of-order engine. Front (orange): Datapath with Register File, Control Unit, MUX & 64-bit ALU.',
    tryDe: 'Klicke unten Schritt 3 → 4 → 5 → 8 durch: Beobachte, wie die Control Unit die orangen Signale RegWrite=1 und ALUOp=ADD genau im richtigen Takt aufleuchten lässt.',
    tryEn: 'Step through Trace 3 → 4 → 5 → 8 below to watch orange control wires light up for RegWrite=1 and ALUOp=ADD.',
  },
  {
    id: 'level5',
    num: 5,
    titleDe: 'Ebene 5 · Logik & CMOS-NAND',
    titleEn: 'Level 5 · Logic & CMOS NAND',
    shortDe: '5 · CMOS',
    shortEn: '5 · CMOS',
    camPos: [18.8, 4.2, 5.8],
    target: [18.6, 1.0, -0.5],
    descDe: 'Carry-Lookahead-Adder (CLA) & 3D CMOS-NAND mit pMOS-Pull-Up / nMOS-Pull-Down.',
    descEn: 'Carry-lookahead adder (CLA) & 3D CMOS NAND with pMOS pull-up / nMOS pull-down.',
    goalDe: 'Bis zur Physik hinuntersehen: Jede Software-Addition wird in parallele Logik (CLA) und schaltende CMOS-Transistoren zerlegt — und genau beim Umladen der Kapazität entsteht Abwärme.',
    goalEn: 'Zoom down to physics: every instruction becomes parallel adder logic (CLA) and CMOS transistor switches dissipating heat on every toggle.',
    whatDe: 'Hinten: 4-Bit-Carry-Lookahead-Adder (berechnet Überträge parallel statt nacheinander). Vorne: 1 CMOS-NAND-Gatter aus 2 parallelen pMOS oben (Gelb VDD Pull-Up) und 2 seriellen nMOS unten (Grün GND Pull-Down).',
    whatEn: 'Back: 4-bit Carry-Lookahead Adder (parallel carry). Front: single CMOS NAND gate with 2 parallel pMOS pull-ups (VDD) and 2 series nMOS pull-downs (GND).',
    tryDe: 'Schalte links die Eingänge A und B zwischen 0 und 1 um: Nur bei A=1 & B=1 leiten BEIDE unteren nMOS-Transistoren und ziehen den Ausgang Y auf 0 (GND)!',
    tryEn: 'Toggle inputs A and B on the left: only when A=1 AND B=1 do BOTH bottom nMOS transistors pull output Y down to 0 (GND)!',
  },
];

export const TRACE_STEPS = [
  {
    id: 0,
    shortDe: 'RAM Fetch',
    shortEn: 'RAM Fetch',
    level: 'level1',
    targetId: 'ram',
    descDe: 'Befehl ADD R3, R1, R2 (64-Bit) wird über den parallelen DDR5-Speicherkanal geladen.',
    descEn: 'Instruction ADD R3, R1, R2 is fetched over the parallel DDR5 memory channel.',
    signals: { RegWrite: 0, ALUSrc: 0, ALUOp: 'IDLE', MemWrite: 0 },
    pts: [[4.3, 1.1, -0.5], [2.8, 0.8, -0.5], [1.4, 0.7, -0.5]],
  },
  {
    id: 1,
    shortDe: 'L3→L2→L1',
    shortEn: 'L3→L2→L1',
    level: 'level3',
    targetId: 'l3_cache',
    descDe: 'Hierarchie-Durchlauf: L3 (~12 ns) → L2 (~3,5 ns) → L1i-Cache (~1 ns) in Core 0.',
    descEn: 'Cache hierarchy lookup: L3 (~12 ns) → L2 (~3.5 ns) → L1i (~1 ns) inside Core 0.',
    signals: { RegWrite: 0, ALUSrc: 0, ALUOp: 'IDLE', MemWrite: 0 },
    pts: [[0.0, 0.75, 0.45], [-0.45, 0.78, -0.4], [-0.85, 0.82, -0.82]],
  },
  {
    id: 2,
    shortDe: 'Front-End',
    shortEn: 'Front-End',
    level: 'level4',
    targetId: 'bpu',
    descDe: 'Program Counter (PC) & Branch Prediction Unit (BPU) liefern den Befehl aus L1i an den Decoder.',
    descEn: 'Program Counter (PC) & Branch Prediction Unit (BPU) feed the instruction from L1i to Decoder.',
    signals: { RegWrite: 0, ALUSrc: 0, ALUOp: 'FETCH', MemWrite: 0 },
    pts: [[7.4, 1.25, -2.1], [8.5, 1.25, -2.1], [9.7, 1.25, -2.1]],
  },
  {
    id: 3,
    shortDe: 'Decoder/CU',
    shortEn: 'Decoder/CU',
    level: 'level4',
    targetId: 'control_unit',
    descDe: 'Decoder zerlegt ADD in µops. Control Unit feuert orange Steuersignale: RegWrite=1, ALUSrc=0, ALUOp=ADD.',
    descEn: 'Decoder cracks ADD into µops. Control Unit asserts orange signals: RegWrite=1, ALUSrc=0, ALUOp=ADD.',
    signals: { RegWrite: 1, ALUSrc: 0, ALUOp: 'ADD', MemWrite: 0 },
    pts: [[9.7, 1.25, -2.1], [10.8, 1.25, -1.9], [10.2, 1.25, 0.45]],
  },
  {
    id: 4,
    shortDe: 'Reg-Read',
    shortEn: 'Reg-Read',
    level: 'level4',
    targetId: 'reg_file',
    descDe: 'Scheduler gibt µop frei. Register File liest Operanden R1 = 42 und R2 = 58 aus.',
    descEn: 'Scheduler dispatches µop. Register File outputs operands R1 = 42 and R2 = 58.',
    signals: { RegWrite: 1, ALUSrc: 0, ALUOp: 'ADD', MemWrite: 0 },
    pts: [[8.2, 1.25, 0.9], [9.3, 1.25, 1.25], [10.9, 1.25, 1.25]],
  },
  {
    id: 5,
    shortDe: 'ALU (CLA)',
    shortEn: 'ALU (CLA)',
    level: 'level4',
    targetId: 'alu',
    descDe: '64-Bit-ALU berechnet A + B = 42 + 58 = 100 parallel über Carry-Lookahead-Logik (CLA).',
    descEn: '64-bit ALU computes A + B = 42 + 58 = 100 in parallel using Carry-Lookahead logic (CLA).',
    signals: { RegWrite: 1, ALUSrc: 0, ALUOp: 'ADD', MemWrite: 0 },
    pts: [[10.9, 1.25, 1.25], [12.1, 1.25, 1.25], [12.9, 1.25, 1.25]],
  },
  {
    id: 6,
    shortDe: 'CMOS NAND',
    shortEn: 'CMOS NAND',
    level: 'level5',
    targetId: 'cmos_nand',
    descDe: 'Millionen pMOS/nMOS-Transistoren schalten Ladung C·V². Energieverlust als Wärme: P = α·C·V²·f.',
    descEn: 'Millions of pMOS/nMOS transistors charge/discharge C·V². Dynamic heat loss: P = α·C·V²·f.',
    signals: { RegWrite: 1, ALUSrc: 0, ALUOp: 'ADD', MemWrite: 0 },
    pts: [[18.6, 1.85, 0.6], [18.6, 1.15, 0.6], [19.8, 1.15, 0.6]],
  },
  {
    id: 7,
    shortDe: 'Write-Back',
    shortEn: 'Write-Back',
    level: 'level4',
    targetId: 'rob',
    descDe: 'Re-Order Buffer (ROB) bestätigt den Befehl. Ergebnis 100 wird sauber nach R3 zurückgeschrieben.',
    descEn: 'Re-Order Buffer (ROB) commits in order. Result 100 is written back into register R3.',
    signals: { RegWrite: 1, ALUSrc: 0, ALUOp: 'COMMIT', MemWrite: 0 },
    pts: [[12.9, 1.25, 1.25], [12.3, 1.25, -0.45], [8.2, 1.25, 0.9]],
  },
];

export const PC_COMPONENTS = {
  psu: {
    nameDe: 'Netzteil (PSU 750 W)', nameEn: 'Power Supply (PSU 750 W)', level: 1,
    scaleDe: '12 V / 5 V / 3,3 V · >90 % Wirkungsgrad', scaleEn: '12 V / 5 V / 3.3 V · >90% eff.',
    descDe: 'Wandelt 230 V Wechselspannung in präzise geregelte Gleichspannungen. Speist Mainboard (24-Pin ATX) und CPU-VRMs (8-Pin EPS) über gelbe/grüne Leitungen.',
    descEn: 'Converts 230 V AC to tightly regulated DC rails feeding motherboard (24-pin ATX) and CPU VRMs (8-pin EPS).',
    learnDe: 'CPU-Kerne brauchen ~1 V bei >150 A — Spannungsregler (VRMs) auf dem Board wandeln die 12 V erst kurz vor dem Sockel herunter, um Leitungsverluste (I²·R) klein zu halten.',
    learnEn: 'CPU cores draw >150 A at ~1 V, so motherboard VRMs step 12 V down right next to the socket to minimize I²R loss.',
    signals: 'VDD (Gelb) · GND (Grün)',
  },
  mainboard: {
    nameDe: 'ATX-Mainboard (8-Layer PCB)', nameEn: 'ATX Motherboard (8-Layer PCB)', level: 1,
    scaleDe: '8 Kupferlagen · Impedanz 50 Ω / 85 Ω diff.', scaleEn: '8 copper layers · 50 Ω / 85 Ω diff.',
    descDe: 'Verbindet alle Komponenten über impedanzkontrollierte Kupferbahnen. Trennt parallele Speicherkanäle (DDR5) von seriellen Hochgeschwindigkeits-PCIe-Links.',
    descEn: 'Interconnects every subsystem with impedance-controlled copper traces separating parallel DDR5 from serial PCIe.',
    learnDe: 'Bei Gigahertz-Frequenzen verhalten sich Leiterbahnen wie Hochfrequenz-Wellenleiter — deshalb sieht man oft schlangenförmige Längenausgleiche.',
    learnEn: 'At GHz frequencies copper traces act like transmission lines — serpentine routing equalizes travel time.',
    signals: 'Daten (Cyan) · Takt (Violett) · Power (Gelb/Grün)',
  },
  ram: {
    nameDe: 'DDR5-RAM (Dual-Channel)', nameEn: 'DDR5 RAM (Dual-Channel)', level: 1,
    scaleDe: 'Latenz ~50–80 ns · ~100 Mrd. Transistoren/Modul', scaleEn: 'Latency ~50–80 ns · ~100B transistors/module',
    descDe: 'Parallele 32/64-Bit-Speicherkanäle mit gemeinsamen Datenleitungen und separatem Strobe-Takt. Hoher Gleichlauf-Aufwand (Skew) begrenzt die Leitungslänge.',
    descEn: 'Parallel data buses with shared clock strobe. Tight trace-length matching limits cable distance.',
    learnDe: 'Ein RAM-Zugriff (~60 ns) dauert ~150× länger als ein einziger CPU-Takt — genau deshalb brauchen CPUs mehrstufige Caches.',
    learnEn: 'One RAM fetch (~60 ns) costs ~150 CPU cycles — the primary reason multi-level caches exist.',
    signals: 'Paralleler Datenbus (Cyan) · Strobe (Violett)',
  },
  gpu: {
    nameDe: 'GPU (PCIe 5.0 x16)', nameEn: 'GPU (PCIe 5.0 x16)', level: 1,
    scaleDe: '~80 Mrd. Transistoren · 64 GB/s bidirektional', scaleEn: '~80B transistors · 64 GB/s duplex',
    descDe: 'Über 16 serielle Punkt-zu-Punkt-Links (differentielle Paare TX+/TX− und RX+/RX−) angebunden. Der Takt ist über CDR (Clock Data Recovery) im Signal eingebettet!',
    descEn: 'Connected via 16 serial point-to-point differential pairs (TX+/TX−, RX+/RX−). Clock is embedded via CDR!',
    learnDe: 'Differentielle Signale (+/−) heben Störungen automatisch auf und erlauben extrem hohe Datenraten ohne separaten Skew-anfälligen Taktkanal.',
    learnEn: 'Differential pairs cancel electromagnetic noise and eliminate cross-lane clock skew at multi-GHz speeds.',
    signals: 'Seriell TX± / RX± (Cyan) · CDR (Violett)',
  },
  nvme: {
    nameDe: 'NVMe M.2 SSD (PCIe x4)', nameEn: 'NVMe M.2 SSD (PCIe x4)', level: 1,
    scaleDe: 'Latenz ~50–100 µs · 4 PCIe-Lanes', scaleEn: 'Latency ~50–100 µs · 4 PCIe lanes',
    descDe: 'Dauerhafter Flash-Speicher, direkt per 4 seriellen differentiellen PCIe-Lanes (TX±/RX±) ohne alten SATA-Flaschenhals an die CPU gekoppelt.',
    descEn: 'Non-volatile flash storage linked straight to CPU via 4 differential PCIe lanes bypassing SATA.',
    learnDe: 'Trotz rasanter >7 GB/s Bandbreite ist Flash-Zugriff (~50 µs) noch rund 1.000× langsamer als RAM (~60 ns).',
    learnEn: 'Even at >7 GB/s, flash latency (~50 µs) remains ~1,000× slower than DRAM (~60 ns).',
    signals: 'Seriell TX± / RX± (Cyan)',
  },
  ihs: {
    nameDe: 'Heatspreader (IHS · vernickeltes Kupfer)', nameEn: 'Heatspreader (IHS · Nickel Copper)', level: 2,
    scaleDe: 'Wärmeleitfähigkeit ~400 W/(m·K)', scaleEn: 'Thermal conductivity ~400 W/(m·K)',
    descDe: 'Verteilt die extreme Punkt-Abwärme des winzigen Silizium-Dies (~100–250 W/cm²) auf den Kühler. Klicke „IHS abnehmen“, um den Die freizulegen!',
    descEn: 'Spreads intense silicon die heat (~100–250 W/cm²) into the cooler. Toggle “Remove IHS” to inspect the die!',
    learnDe: 'Die Leistungsdichte moderner CPUs liegt deutlich über der einer heißen Herdplatte — Wärmeabfuhr begrenzt heute die maximale Taktrate.',
    learnEn: 'Modern CPU power density exceeds a stovetop burner — cooling strictly limits peak frequency.',
    signals: 'Thermischer Pfad (Passiv)',
  },
  pins: {
    nameDe: 'LGA-Pin-Matrix („Pin-Paradoxon“)', nameEn: 'LGA Pin Matrix (“Pin Paradox”)', level: 2,
    scaleDe: '1.700+ Kontakte · ~20 % Power / GND', scaleEn: '1,700+ contacts · ~20% Power / GND',
    descDe: 'Obwohl eine CPU Milliarden Transistoren besitzt, genügen ~1.700 Pins: Hochgeschwindigkeits-I/O wird gemultiplext, während ~20 % (Gelb/Grün) für hohe Ströme (>150 A) als Power/GND reserviert sind.',
    descEn: 'Billions of transistors fit behind ~1,700 contacts because I/O is serialized/multiplexed while ~20% (yellow/green) carry >150 A of power/ground.',
    learnDe: 'Rechenleistung wächst nach Moore schneller als die Anzahl physischer Pins — deshalb müssen Daten im Inneren bleiben (Caches) oder seriell über wenige High-Speed-Lanes laufen.',
    learnEn: 'Transistor counts outpace pin counts — forcing architectures to keep data inside caches and serialize I/O.',
    signals: 'VDD (Gelb) · GND (Grün) · I/O (Cyan) · RefClk (Violett)',
  },
  die: {
    nameDe: 'Silizium-Die (Monolithisch)', nameEn: 'Silicon Die (Monolithic)', level: 3,
    scaleDe: '~20 Mrd. Transistoren · ~215 mm² (3–5 nm)', scaleEn: '~20B transistors · ~215 mm² (3–5 nm)',
    descDe: 'Hier sitzen 8 Kerne, Caches, Speichercontroller (IMC) und H-Tree-Taktnetz. Wegen der Abwärme können nie alle Bereiche gleichzeitig bei Maximaltakt laufen („Dark Silicon“).',
    descEn: 'Houses 8 cores, caches, IMC, and H-tree clock. Thermal limits keep unused blocks powered down (“Dark Silicon”).',
    learnDe: 'Seit dem Ende von Dennard-Scaling skaliert die Leistung nicht mehr über höhere Spannung/Takt, sondern über Spezialisierung und abschaltbare Blöcke.',
    learnEn: 'After Dennard scaling ended, performance relies on parallelism, accelerators, and gating idle silicon dark.',
    signals: 'H-Tree Takt (Violett) · Mesh-Bus (Cyan)',
  },
  l3_cache: {
    nameDe: 'L3-Shared-Cache (~35 % Die-Fläche)', nameEn: 'L3 Shared Cache (~35% Die Area)', level: 3,
    scaleDe: '32 MB SRAM · Latenz ~10–15 ns', scaleEn: '32 MB SRAM · Latency ~10–15 ns',
    descDe: 'Caches belegen rund ein Drittel der Chipfläche, um den riesigen Geschwindigkeitsunterschied zwischen CPU (~0,3 ns Takt) und RAM (~50–80 ns) abzufedern.',
    descEn: 'Caches occupy ~35% of silicon area to bridge the massive latency gap between core (~0.3 ns clock) and RAM (~50–80 ns).',
    learnDe: '1 Bit SRAM braucht 6 Transistoren (kein Refresh nötig), 1 Bit DRAM nur 1 Transistor + Kondensator — darum ist Cache rasend schnell, aber flächenhungrig.',
    learnEn: 'SRAM uses 6 transistors per bit (fast, no refresh) vs. 1T1C in DRAM — explaining why caches stay small yet huge in die area.',
    signals: 'Datenbus (Cyan) · SRAM-Power (Gelb)',
  },
  core0: {
    nameDe: 'CPU-Kern 0 (Aktiv)', nameEn: 'CPU Core 0 (Active)', level: 3,
    scaleDe: 'L1 ~1 ns · L2 ~3,5 ns · ~1,2 Mrd. Transistoren', scaleEn: 'L1 ~1 ns · L2 ~3.5 ns · ~1.2B transistors',
    descDe: 'Führt gerade den Trace-Befehl ADD R3, R1, R2 aus. Im Thermal-Modus glüht er durch dynamische Schaltverlustleistung P = α·C·V²·f.',
    descEn: 'Currently executing ADD R3, R1, R2. Glows hot under Thermal overlay via dynamic switching power P = α·C·V²·f.',
    learnDe: 'Weil die Spannung V quadratisch (V²) in die Verlustleistung eingeht, spart leichtes Untertakten/Absenken von V überproportional viel Strom und Hitze.',
    learnEn: 'Because voltage enters quadratically (V²), small voltage drops yield massive energy and thermal savings.',
    signals: 'Clock ON (Violett) · Power ON (Gelb)',
  },
  dark_core: {
    nameDe: 'Inaktiver Kern (Dark Silicon)', nameEn: 'Idle Core (Dark Silicon)', level: 3,
    scaleDe: 'Clock Gating & Power Gating aktiv', scaleEn: 'Clock Gating & Power Gating active',
    descDe: 'Ungenutzte Kerne werden im Thermal-Modus durch Clock Gating (Takt-Stopp) und Power Gating (Spannung getrennt) komplett abgedunkelt, damit der Chip nicht überhitzt.',
    descEn: 'Unused cores are darkened via Clock Gating (halting the violet clock tree) and Power Gating (cutting VDD) to respect thermal budgets.',
    learnDe: 'Clock Gating stoppt dynamische Schaltverluste (α·C·V²·f), Power Gating verhindert zusätzlich statische Leckströme bei Nanometer-Transistoren.',
    learnEn: 'Clock gating halts dynamic switching power; power gating cuts static leakage currents in nanometer transistors.',
    signals: 'CLK=GATED · VDD=OFF',
  },
  bpu: {
    nameDe: 'Front-End: BPU & Program Counter', nameEn: 'Front-End: BPU & Program Counter', level: 4,
    scaleDe: '~1–2 Zyklen · >97 % Trefferquote', scaleEn: '~1–2 cycles · >97% accuracy',
    descDe: 'Die Branch Prediction Unit (BPU) rät Sprungziele voraus, sodass der Program Counter (PC) Befehle ohne Pause aus dem L1i-Cache nachschieben kann.',
    descEn: 'Predicts conditional branches so the Program Counter keeps fetching smoothly from L1i cache.',
    learnDe: 'Eine einzige falsche Sprungvorhersage kostet 15–20 verlorene Takte (Pipeline-Flush) — deshalb investieren CPUs enorme Logik in die BPU.',
    learnEn: 'A single mispredicted branch wastes 15–20 cycles flushing the pipeline.',
    signals: 'Befehlspfad (Cyan) · Takt (Violett)',
  },
  decoder: {
    nameDe: 'Instruction Decoder & µop-Cache', nameEn: 'Instruction Decoder & µop Cache', level: 4,
    scaleDe: '4–6 Befehle/Takt → RISC-ähnliche µops', scaleEn: '4–6 inst/cycle → RISC µops',
    descDe: 'Übersetzt komplexe x86-Befehle in einfache Mikro-Operationen (µops) und legt heiße Schleifen im schnellen µop-Cache ab.',
    descEn: 'Translates variable-length instructions into fixed micro-operations (µops) cached for tight loops.',
    learnDe: 'Selbst klassische CISC-CPUs (x86) arbeiten im Kern wie schlanke RISC-Prozessoren — der Decoder ist die Brücke zwischen beiden Welten.',
    learnEn: 'Even x86 CISC CPUs execute streamlined RISC-like µops internally thanks to the decoder.',
    signals: 'µop-Strom (Cyan) · Steuersignale (Orange)',
  },
  rob: {
    nameDe: 'Back-End: ROB & Reservation Station', nameEn: 'Back-End: ROB & Reservation Station', level: 4,
    scaleDe: '256–512 Einträge · Out-of-Order Execution', scaleEn: '256–512 entries · Out-of-Order Execution',
    descDe: 'Die Reservation Station plant bereite µops dynamisch auf Execution Ports ein; der Re-Order Buffer (ROB) stellt sicher, dass Ergebnisse streng in Programmreihenfolge committed werden.',
    descEn: 'Scheduler dispatches ready µops out-of-order; ROB commits results strictly in program order.',
    learnDe: '„Out-of-Order ausführen, In-Order sichtbar machen“ ist der wichtigste Geschwindigkeitstrick moderner CPUs, ohne dass Programme falsche Ergebnisse sehen.',
    learnEn: 'Execute out-of-order, commit in-order — unlocking massive parallelism while preserving exact program semantics.',
    signals: 'Steuerung (Orange) · Daten (Cyan)',
  },
  reg_file: {
    nameDe: 'Register File (64-Bit)', nameEn: 'Register File (64-bit)', level: 4,
    scaleDe: 'Latenz <0,5 ns · ~180 phys. Register', scaleEn: 'Latency <0.5 ns · ~180 phys. regs',
    descDe: 'Schnellster Speicher der gesamten CPU. Liefert R1 (= 42) und R2 (= 58) an die ALU und speichert das Ergebnis in R3 (= 100), sobald RegWrite = 1 aktiv ist.',
    descEn: 'Fastest storage in the CPU. Feeds R1 (42) and R2 (58) to the ALU and writes R3 (100) when RegWrite=1.',
    learnDe: 'Interne Register-Umbenennung (Register Renaming) vermeidet künstliche Wartepausen, wenn zwei Befehle denselben Registernamen wiederverwenden.',
    learnEn: 'Register renaming removes false dependencies when unrelated instructions reuse the same register name.',
    signals: 'RegWrite (Orange) · Operanden (Cyan)',
  },
  control_unit: {
    nameDe: 'Control Unit (Steuerwerk)', nameEn: 'Control Unit', level: 4,
    scaleDe: 'Erzeugt Steuer-Signale pro Takt', scaleEn: 'Drives control bus every cycle',
    descDe: 'Das Gehirn des Datenpfads: Übersetzt den Opcode in orange Steuersignale (RegWrite, ALUSrc, ALUOp, MemWrite) für Register, Multiplexer, ALU und Speicher.',
    descEn: 'Translates opcodes into orange control signals (RegWrite, ALUSrc, ALUOp, MemWrite) steering the entire datapath.',
    learnDe: 'Die ALU weiß nicht selbst, ob sie addieren oder vergleichen soll — erst die orangen Leitungen der Control Unit schalten den Datenpfad um.',
    learnEn: 'The ALU only knows what to do because orange control lines steer muxes, ALU opcodes, and write enables.',
    signals: 'RegWrite · ALUSrc · ALUOp · MemWrite (Orange)',
  },
  alu: {
    nameDe: '64-Bit-ALU (Execution Port)', nameEn: '64-bit ALU (Execution Port)', level: 4,
    scaleDe: '1 Takt Latenz · ~100.000 Transistoren', scaleEn: '1 cycle latency · ~100k transistors',
    descDe: 'Arithmetic Logic Unit: Führt Additionen, Logik und Bit-Verschiebungen aus. Gesteuert über ALUOp und gespeist vom Multiplexer (ALUSrc).',
    descEn: 'Executes arithmetic & bitwise logic guided by ALUOp and multiplexer input selection ALUSrc.',
    learnDe: 'Subtraktion ist in Zweierkomplement-Logik einfach eine Addition mit invertierten Bits plus Carry-In = 1 — das spart eigene Schaltungen.',
    learnEn: 'In two’s complement binary, subtraction is simply addition with inverted bits and carry-in = 1.',
    signals: 'ALUOp (Orange) · Ergebnis (Cyan)',
  },
  cla: {
    nameDe: 'Carry-Lookahead-Adder (CLA)', nameEn: 'Carry-Lookahead Adder (CLA)', level: 5,
    scaleDe: 'O(log n) Verzögerung statt O(n) Ripple', scaleEn: 'O(log n) delay vs. O(n) ripple',
    descDe: 'Berechnet Überträge (Carries) über Generate Gᵢ = Aᵢ·Bᵢ und Propagate Pᵢ = Aᵢ⊕Bᵢ parallel voraus — so wartet Bit 63 nicht erst auf Bit 0!',
    descEn: 'Computes carries ahead in parallel using Gᵢ = Aᵢ·Bᵢ and Pᵢ = Aᵢ⊕Bᵢ so bit 63 never waits for bit 0.',
    learnDe: 'Ein simpler Ripple-Carry-Addierer wäre bei 64 Bit viel zu langsam für 5 GHz — CLA tauscht etwas mehr Fläche gegen drastisch kürzere Logik-Laufzeit.',
    learnEn: 'CLA trades a few extra transistors for logarithmic carry depth, making 5 GHz 64-bit arithmetic possible.',
    signals: 'Gᵢ / Pᵢ / Sum Sᵢ (Cyan)',
  },
  cmos_nand: {
    nameDe: 'CMOS-NAND-Gatter (2-Input)', nameEn: 'CMOS NAND Gate (2-Input)', level: 5,
    scaleDe: '4 Transistoren (2 pMOS + 2 nMOS) · ~20 nm Pitch', scaleEn: '4 transistors (2 pMOS + 2 nMOS) · ~20 nm pitch',
    descDe: 'Universeller Grundbaustein aller Logik: Zwei parallele pMOS-Transistoren oben (Pull-Up zu Gelb VDD) und zwei serielle nMOS unten (Pull-Down zu Grün GND). Ausgabe Y = ¬(A·B).',
    descEn: 'Universal logic gate: 2 parallel pMOS pull-up (to yellow VDD) and 2 series nMOS pull-down (to green GND). Output Y = ¬(A·B).',
    learnDe: 'Im statischen Ruhezustand fließt fast kein Strom (entweder Pull-Up ODER Pull-Down sperrt). Erst beim Umschalten wird Wärme P = α·C·V²·f frei! Aus NAND allein lässt sich jeder Computer bauen.',
    learnEn: 'In steady state either pull-up or pull-down blocks current — heat fires mainly during switching (P = α·C·V²·f). Every computer can be built from NAND alone.',
    signals: 'VDD (Gelb) · GND (Grün) · Y=¬(A·B) (Cyan)',
  },
};

function makeLabel(text, borderColor = '#22d3ee', sub = '') {
  const el = document.createElement('div');
  el.className = 'pc-label';
  el.style.borderColor = borderColor;
  el.innerHTML = `<strong>${text}</strong>${sub ? `<span>${sub}</span>` : ''}`;
  const obj = new CSS2DObject(el);
  return { obj, el };
}

function makeWire(pts, color, radius = 0.032) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, Math.max(12, pts.length * 8), radius, 6, false);
  const mat = new THREE.MeshBasicMaterial({ color });
  return { mesh: new THREE.Mesh(geo, mat), mat, baseColor: new THREE.Color(color) };
}

export class ComputerArchScene {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.visible = false;
    this.scene.add(this.root);

    this.visible = false;
    this.labelsVisible = true;
    this.activeLevel = 'level1';
    this.ihsRemoved = false;
    this.thermalMode = false;
    this.traceStep = 0;
    this.tracePlaying = false;
    this.traceAccum = 0;
    this.traceProgress = 0;
    this.nandA = 1;
    this.nandB = 1;
    this.selectedId = 'ram';
    this.timeSec = 0;

    this.interactables = [];
    this.labels = [];
    this.clickableMeshes = new Map();
    this.coreMeshes = [];
    this.darkClockWires = [];
    this.darkPowerWires = [];
    this.ctrlWires = {};
    this.camAnim = null;

    this._buildLabEnvironment();
    this._buildLevel1Mainboard();
    this._buildLevel2PackageAndPins();
    this._buildLevel3DieAndCaches();
    this._buildLevel4CoreMicroarch();
    this._buildLevel5ClaAndCmos();
    this._buildTracePulse();
    this._buildVrBoard();
    this._updateNandVisuals();
    this._syncLabels();
  }

  _registerClickable(mesh, componentId) {
    mesh.userData = { targetType: 'pc_component', targetId: componentId };
    this.interactables.push(mesh);
    if (!this.clickableMeshes.has(componentId)) this.clickableMeshes.set(componentId, []);
    this.clickableMeshes.get(componentId).push(mesh);
  }

  _addLabel(text, color, sub, pos, minLevel = 1, maxLevel = 5) {
    const { obj, el } = makeLabel(text, color, sub);
    obj.position.set(pos[0], pos[1], pos[2]);
    this.root.add(obj);
    this.labels.push({ obj, el, minLevel, maxLevel });
  }

  _buildLabEnvironment() {
    // Sleek dark engineering studio floor & subtle grid
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 60).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x070d18, roughness: 0.85, metalness: 0.25 })
    );
    floor.position.set(9, -1.2, 0);
    this.root.add(floor);

    const grid = new THREE.GridHelper(64, 64, 0x1e3a5f, 0x0f1c30);
    grid.position.set(9, -1.18, 0);
    this.root.add(grid);

    // Bright studio lighting
    this.root.add(new THREE.AmbientLight(0xcbd5e1, 0.55));
    const key = new THREE.DirectionalLight(0xf8fafc, 1.45);
    key.position.set(10, 22, 16);
    this.root.add(key);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.75);
    rim.position.set(-14, 10, -14);
    this.root.add(rim);
    const warm = new THREE.PointLight(0xfbbf24, 18, 45, 1.4);
    warm.position.set(18, 8, 6);
    this.root.add(warm);

    // Guiding bridge arcs connecting the 5 zoom zones across space
    this.root.add(makeWire([[1.4, 0.6, -0.5], [4.5, 1.1, -0.5], [6.6, 1.0, -0.5]], 0x38bdf8, 0.045).mesh);
    this.root.add(makeWire([[13.5, 1.0, -0.5], [15.5, 1.0, -0.5], [16.5, 1.0, -0.5]], 0xf97316, 0.04).mesh);
  }

  // =========================================================================
  // EBENE 1: PC-Gehäuse (Explosionsansicht), Mainboard, PSU, DDR5, GPU, NVMe
  // =========================================================================
  _buildLevel1Mainboard() {
    const pcbMat = new THREE.MeshStandardMaterial({ color: 0x0f2720, roughness: 0.55, metalness: 0.25 });
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.26, 8.6), pcbMat);
    pcb.position.set(0, 0, 0);
    this._registerClickable(pcb, 'mainboard');
    this.root.add(pcb);

    // Exploded chassis aluminum frame
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.35, transparent: true, opacity: 0.45 });
    const chassisOutline = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(14.5, 3.8, 10.6)),
      new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.55 })
    );
    chassisOutline.position.set(-0.6, 0.9, 0);
    this.root.add(chassisOutline);

    // PSU (Power Supply Unit) on bottom-left
    const psu = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.5, 2.5),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.4 })
    );
    psu.position.set(-6.9, 0.3, 3.2);
    this._registerClickable(psu, 'psu');
    this.root.add(psu);
    const fanGrill = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 20), frameMat);
    fanGrill.position.set(-6.9, 1.08, 3.2);
    this.root.add(fanGrill);

    // Yellow (VDD) & Green (GND) power cables from PSU to ATX 24-Pin and CPU 8-Pin EPS
    for (let i = 0; i < 4; i++) {
      const zOff = (i - 1.5) * 0.14;
      const isGnd = i % 2 === 1;
      const col = isGnd ? WIRE_COLORS.ground : WIRE_COLORS.power;
      this.root.add(makeWire([[-5.3, 0.55, 2.8 + zOff], [-3.8, 0.95, 2.2 + zOff], [-3.4, 0.25, -2.8 + zOff]], col, 0.036).mesh);
      this.root.add(makeWire([[-5.3, 0.5, 3.2 + zOff], [-4.8, 0.45, 0.2 + zOff], [-1.8, 0.3, -2.8 + zOff]], col, 0.032).mesh);
    }

    // 2x DDR5 RAM DIMMs on the right of CPU socket
    const ramMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.32 });
    const ramLedMat = new THREE.MeshBasicMaterial({ color: WIRE_COLORS.data });
    [3.85, 4.55].forEach((rx) => {
      const dimm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.35, 4.2), ramMat);
      dimm.position.set(rx, 0.8, -0.5);
      this._registerClickable(dimm, 'ram');
      this.root.add(dimm);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 4.1), ramLedMat);
      led.position.set(rx, 1.5, -0.5);
      this.root.add(led);
    });

    // WIDE PARALLEL DDR5 Memory Bus (12 cyan lines + 1 violet strobe clock)
    for (let i = 0; i < 12; i++) {
      const z = -1.9 + i * 0.25;
      this.root.add(makeWire([[1.48, 0.17, z], [3.8, 0.17, z]], WIRE_COLORS.data, 0.022).mesh);
    }
    this.root.add(makeWire([[1.48, 0.2, 1.15], [3.8, 0.2, 1.15]], WIRE_COLORS.clock, 0.028).mesh);

    // GPU (PCIe x16) below CPU
    const gpu = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.95, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.78, roughness: 0.28 })
    );
    gpu.position.set(-0.2, 0.68, 2.75);
    this._registerClickable(gpu, 'gpu');
    this.root.add(gpu);
    const gpuAccent = new THREE.Mesh(
      new THREE.BoxGeometry(5.4, 0.09, 0.12),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    gpuAccent.position.set(-0.2, 1.16, 3.62);
    this.root.add(gpuAccent);

    // NVMe M.2 SSD (PCIe x4)
    const nvme = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.18, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.35 })
    );
    nvme.position.set(-3.4, 0.24, 1.35);
    this._registerClickable(nvme, 'nvme');
    this.root.add(nvme);

    // SERIAL PCIe Differential Pair Links (TX+/TX-, RX+/RX-) with Embedded Clock (CDR) markers!
    [-0.9, -0.3, 0.3, 0.9].forEach((xo) => {
      // TX+ / TX-
      this.root.add(makeWire([[xo - 0.05, 0.17, 1.0], [xo - 0.05, 0.17, 1.9]], WIRE_COLORS.data, 0.017).mesh);
      this.root.add(makeWire([[xo + 0.05, 0.17, 1.0], [xo + 0.05, 0.17, 1.9]], 0x0891b2, 0.017).mesh);
      // CDR Embedded clock marker pulse bead
      const cdr = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.14), new THREE.MeshBasicMaterial({ color: WIRE_COLORS.clock }));
      cdr.position.set(xo, 0.21, 1.45);
      this.root.add(cdr);
    });
    // NVMe x4 serial pair
    this.root.add(makeWire([[-1.48, 0.17, 0.45], [-2.2, 0.17, 1.2]], WIRE_COLORS.data, 0.018).mesh);
    this.root.add(makeWire([[-1.48, 0.17, 0.56], [-2.2, 0.17, 1.32]], 0x0891b2, 0.018).mesh);

    // Labels for Level 1
    this._addLabel('PSU (750 W)', '#facc15', '12 V / GND (Gelb/Grün)', [-6.9, 1.7, 3.2], 1, 1);
    this._addLabel('DDR5 (Parallel)', '#22d3ee', '12+ Daten + Strobe (~60 ns)', [4.2, 2.0, -0.5], 1, 2);
    this._addLabel('PCIe x16 (Seriell)', '#22d3ee', 'TX+/TX− · RX+/RX− · CDR', [-0.2, 1.65, 3.1], 1, 1);
    this._addLabel('NVMe M.2 (x4)', '#a855f7', 'Seriell + Embedded Clock', [-3.4, 0.85, 1.35], 1, 1);
    this._addLabel('CPU-Sockel (LGA)', '#f97316', 'Klick für Ebene 2–3', [0, 1.45, -2.2], 1, 1);
  }

  // =========================================================================
  // EBENE 2: CPU-Package, Flip-Chip-Substrat, abnehmbarer IHS & LGA-Pin-Matrix
  // =========================================================================
  _buildLevel2PackageAndPins() {
    // Flip-Chip BGA Package Substrate
    const pkgMat = new THREE.MeshStandardMaterial({ color: 0x0e6b54, roughness: 0.42, metalness: 0.3 });
    const substrate = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.22, 2.96), pkgMat);
    substrate.position.set(0, 0.25, -0.5);
    this._registerClickable(substrate, 'pins');
    this.root.add(substrate);

    // Removable Heatspreader (IHS)
    this.ihsGroup = new THREE.Group();
    const ihsMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.22 });
    const ihsBody = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.24, 2.38), ihsMat);
    ihsBody.position.set(0, 0.68, -0.5);
    this._registerClickable(ihsBody, 'ihs');
    this.ihsGroup.add(ihsBody);
    const ihsTrim = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.08, 2.72), ihsMat);
    ihsTrim.position.set(0, 0.56, -0.5);
    this.ihsGroup.add(ihsTrim);
    this.root.add(this.ihsGroup);

    // Exploded 16x16 = 256 LGA Pin Matrix hovering beside substrate when viewed closely
    const n = 16;
    const pinMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.16, 6),
      new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.85, roughness: 0.25 }),
      n * n
    );
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    let idx = 0;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        dummy.position.set((c - (n - 1) / 2) * 0.165, 0.02, -0.5 + (r - (n - 1) / 2) * 0.165);
        dummy.updateMatrix();
        pinMesh.setMatrixAt(idx, dummy.matrix);
        // ~20% Power (Yellow) & Ground (Green), rest high-speed I/O (Cyan) + few RefClk (Violet)
        const pattern = (r + c) % 5;
        if (pattern === 0) col.setHex(WIRE_COLORS.power);
        else if (pattern === 2 && (r < 4 || r > 11 || c < 4 || c > 11)) col.setHex(WIRE_COLORS.ground);
        else if (r === 7 && (c === 7 || c === 8)) col.setHex(WIRE_COLORS.clock);
        else col.setHex(WIRE_COLORS.data);
        pinMesh.setColorAt(idx, col);
        idx++;
      }
    }
    pinMesh.instanceMatrix.needsUpdate = true;
    if (pinMesh.instanceColor) pinMesh.instanceColor.needsUpdate = true;
    this._registerClickable(pinMesh, 'pins');
    this.root.add(pinMesh);

    this._addLabel('Pin-Paradoxon', '#facc15', '~20 % Power/GND · Rest I/O-Multiplexing', [-1.85, 0.95, -0.5], 2, 2);
    this._addLabel('IHS Heatspreader', '#cbd5e1', 'Abnehmbar (Toggle links)', [0, 1.45, -1.75], 2, 2);
  }

  // =========================================================================
  // EBENE 3: CPU-Die, 8 Kerne, L1/L2/L3-Cache (~35 %), Mesh & H-Tree-Taktnetz
  // =========================================================================
  _buildLevel3DieAndCaches() {
    const die = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.14, 2.15),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.85 })
    );
    die.position.set(0, 0.44, -0.5);
    this._registerClickable(die, 'die');
    this.root.add(die);

    // 8 CPU Cores (2 rows x 4 cols) with dedicated L1 & L2 cache strips
    for (let i = 0; i < 8; i++) {
      const row = i < 4 ? 0 : 1;
      const col = i % 4;
      const x = -0.78 + col * 0.52;
      const z = row === 0 ? -1.08 : 0.08;
      const isHot = i === 0 || i === 1;

      const cMat = new THREE.MeshStandardMaterial({
        color: isHot ? 0x2563eb : 0x1e3a5f,
        emissive: isHot ? 0x0ea5e9 : 0x0f172a,
        emissiveIntensity: isHot ? 0.38 : 0.12,
        roughness: 0.3,
        metalness: 0.65,
      });
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.09, 0.48), cMat);
      core.position.set(x, 0.55, z);
      this._registerClickable(core, isHot ? 'core0' : 'dark_core');
      this.root.add(core);
      this.coreMeshes.push({ mesh: core, mat: cMat, isHot, index: i });

      // Tiny L1 + L2 cache band inside each core
      const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.1), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      l1.position.set(x, 0.61, z + (row === 0 ? 0.18 : -0.18));
      this.root.add(l1);

      // Violet H-Tree Clock branches to each core
      const clkWire = makeWire([[0, 0.58, -0.5], [x, 0.58, -0.5], [x, 0.58, z]], WIRE_COLORS.clock, 0.011);
      this.root.add(clkWire.mesh);
      if (!isHot) this.darkClockWires.push(clkWire);

      // Yellow VDD feed branch to idle cores (dimmed by Power Gating!)
      if (!isHot) {
        const pwrWire = makeWire([[x, 0.53, z - 0.24], [x, 0.53, z + 0.24]], WIRE_COLORS.power, 0.008);
        this.root.add(pwrWire.mesh);
        this.darkPowerWires.push(pwrWire);
      }
    }

    // Large Shared L3 Cache band (~35% die area down the middle!)
    const l3Mat = new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.28,
      roughness: 0.35,
      metalness: 0.5,
    });
    const l3 = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.08, 0.54), l3Mat);
    l3.position.set(0, 0.54, -0.5);
    this._registerClickable(l3, 'l3_cache');
    this.root.add(l3);

    // Cyan Ring/Mesh interconnect wrapping L3
    this.root.add(makeWire([[-0.98, 0.59, -0.78], [0.98, 0.59, -0.78], [0.98, 0.59, -0.22], [-0.98, 0.59, -0.22], [-0.98, 0.59, -0.78]], WIRE_COLORS.data, 0.014).mesh);

    // Die Cache Latency Callouts
    this._addLabel('L1 ~1 ns', '#38bdf8', '64 KB pro Kern', [-0.78, 0.96, -1.18], 3, 3);
    this._addLabel('L2 ~3–4 ns', '#60a5fa', '1 MB pro Kern', [0.78, 0.96, -1.18], 3, 3);
    this._addLabel('L3 ~10–15 ns (~35 % Fläche)', '#2dd4bf', '32 MB Shared Cache', [0, 1.0, -0.5], 3, 3);
    this._addLabel('H-Tree Takt (Violett)', '#a855f7', 'Clock Gating auf Dark Silicon', [0.95, 0.9, 0.42], 3, 3);
  }

  // =========================================================================
  // EBENE 4: Kern-Mikroarchitektur (Front-End, Back-End, Datapath & Control)
  // =========================================================================
  _buildLevel4CoreMicroarch() {
    const cx = 10.2;
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.28, 5.4),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.48, metalness: 0.4 })
    );
    base.position.set(cx, 0.25, -0.5);
    this.root.add(base);

    const addZoneFrame = (x, z, w, d, color) => {
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(w, 0.14, d)),
        new THREE.LineBasicMaterial({ color })
      );
      edges.position.set(x, 0.45, z);
      this.root.add(edges);
    };

    const addBlock = (id, x, z, w, h, d, color, label, sub = '') => {
      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.22,
        roughness: 0.35,
        metalness: 0.4,
      });
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, 0.4 + h / 2, z);
      this._registerClickable(m, id);
      this.root.add(m);
      this._addLabel(label, `#${color.toString(16).padStart(6, '0')}`, sub, [x, 0.55 + h + 0.18, z], 4, 4);
      return m;
    };

    // 3 Framed Architectural Zones
    addZoneFrame(cx, -2.1, 6.8, 1.45, 0x38bdf8);   // Front-End
    addZoneFrame(cx, -0.45, 6.8, 1.35, 0xa855f7);  // Back-End
    addZoneFrame(cx, 1.25, 6.8, 1.55, 0xf97316);   // Datapath & Control

    // Front-End Blocks
    addBlock('bpu', cx - 2.6, -2.1, 1.25, 0.72, 1.0, 0x0284c7, 'BPU / PC', 'Branch Predict');
    addBlock('bpu', cx - 1.1, -2.1, 1.15, 0.65, 1.0, 0x0369a1, 'L1i Cache', '~1 ns');
    addBlock('decoder', cx + 0.55, -2.1, 1.35, 0.78, 1.0, 0x0891b2, 'Decoder', 'x86 → µops');
    addBlock('decoder', cx + 2.3, -2.1, 1.25, 0.65, 1.0, 0x0e7490, 'µop-Cache', 'Hot Loops');

    // Back-End Blocks
    addBlock('rob', cx - 2.2, -0.45, 1.45, 0.75, 0.95, 0x7c3aed, 'Allocator', 'Rename');
    addBlock('rob', cx - 0.3, -0.45, 1.6, 0.85, 0.95, 0x6d28d9, 'ROB', 'Commit Order');
    addBlock('rob', cx + 1.85, -0.45, 1.85, 0.75, 0.95, 0x9333ea, 'Scheduler', 'Exec Ports');

    // Datapath & Control Blocks
    addBlock('reg_file', cx - 2.1, 1.25, 1.45, 0.88, 1.05, 0x0d9488, 'Register File', 'R1=42 · R2=58');
    addBlock('control_unit', cx + 0.0, 0.35, 1.35, 0.52, 0.65, 0xf97316, 'Control Unit', 'Steuerwerk');
    addBlock('alu', cx + 0.7, 1.35, 0.65, 0.68, 0.85, 0x0ea5e9, 'MUX', 'ALUSrc');
    addBlock('alu', cx + 2.25, 1.35, 1.55, 0.92, 1.05, 0x2563eb, '64-Bit ALU', '42 + 58 = 100');

    // Cyan Data Bus paths
    this.root.add(makeWire([[cx - 2.0, 0.85, -2.1], [cx + 2.3, 0.85, -2.1]], WIRE_COLORS.data, 0.04).mesh);
    this.root.add(makeWire([[cx + 0.55, 0.8, -1.55], [cx - 0.3, 0.8, -0.45]], WIRE_COLORS.data, 0.036).mesh);
    this.root.add(makeWire([[cx - 1.35, 0.9, 1.25], [cx + 0.4, 0.9, 1.35], [cx + 1.48, 0.9, 1.35]], WIRE_COLORS.data, 0.045).mesh);

    // 4 Individually Labeled ORANGE Control Signals from Control Unit
    this.ctrlWires.RegWrite = makeWire([[cx - 0.5, 0.8, 0.35], [cx - 2.1, 0.95, 0.85]], WIRE_COLORS.control, 0.032);
    this.ctrlWires.ALUSrc = makeWire([[cx + 0.25, 0.8, 0.55], [cx + 0.7, 0.9, 1.05]], WIRE_COLORS.control, 0.032);
    this.ctrlWires.ALUOp = makeWire([[cx + 0.65, 0.8, 0.45], [cx + 2.1, 0.98, 1.0]], WIRE_COLORS.control, 0.034);
    this.ctrlWires.MemWrite = makeWire([[cx + 0.65, 0.8, 0.25], [cx + 2.5, 0.85, -0.25]], WIRE_COLORS.control, 0.028);
    Object.values(this.ctrlWires).forEach((w) => this.root.add(w.mesh));

    // Violet clock spine running through the core
    this.root.add(makeWire([[cx - 3.3, 0.55, -2.7], [cx - 3.3, 0.55, 2.0]], WIRE_COLORS.clock, 0.036).mesh);
  }

  // =========================================================================
  // EBENE 5: ALU Carry-Lookahead-Adder (CLA) & 3D CMOS-NAND-Gatter
  // =========================================================================
  _buildLevel5ClaAndCmos() {
    const bx = 18.6;
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.25, 5.0),
      new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.5, metalness: 0.35 })
    );
    base.position.set(bx, 0.12, -0.5);
    this.root.add(base);

    // Top-half: 4-bit Carry-Lookahead-Adder (CLA)
    for (let i = 0; i < 4; i++) {
      const lx = bx - 1.7 + i * 1.15;
      const bitBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.42, 0.72),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0ea5e9, emissiveIntensity: 0.28, roughness: 0.35 })
      );
      bitBox.position.set(lx, 0.48, -1.9);
      this._registerClickable(bitBox, 'cla');
      this.root.add(bitBox);
      // Generate/Propagate feed into CLA Lookahead Unit
      this.root.add(makeWire([[lx, 0.48, -1.55], [lx, 0.48, -1.05]], WIRE_COLORS.data, 0.025).mesh);
    }
    const claUnit = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.46, 0.64),
      new THREE.MeshStandardMaterial({ color: 0x7c3aed, emissive: 0xa855f7, emissiveIntensity: 0.25, roughness: 0.35 })
    );
    claUnit.position.set(bx, 0.48, -0.82);
    this._registerClickable(claUnit, 'cla');
    this.root.add(claUnit);
    this._addLabel('Carry-Lookahead-Adder (CLA)', '#38bdf8', 'Gᵢ = Aᵢ·Bᵢ · Pᵢ = Aᵢ⊕Bᵢ → parallel', [bx, 1.35, -1.9], 5, 5);

    // Bottom-half: Single 3D CMOS NAND Gate (2 parallel pMOS pull-up, 2 series nMOS pull-down)
    const nz = 0.9;
    // VDD Yellow Rail (Top) & GND Green Rail (Bottom)
    const vddRail = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 0.26), new THREE.MeshBasicMaterial({ color: WIRE_COLORS.power }));
    vddRail.position.set(bx, 2.25, nz);
    this.root.add(vddRail);
    const gndRail = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 0.26), new THREE.MeshBasicMaterial({ color: WIRE_COLORS.ground }));
    gndRail.position.set(bx, 0.42, nz);
    this.root.add(gndRail);

    const makeTransistor = (x, y, z, col) => {
      const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.25, roughness: 0.32, metalness: 0.4 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.56), m);
      body.position.set(x, y, z);
      this._registerClickable(body, 'cmos_nand');
      this.root.add(body);
      // Polysilicon gate bar
      const gate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.72), new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.6, roughness: 0.3 }));
      gate.position.set(x, y + 0.02, z);
      this.root.add(gate);
      return { body, mat: m, gate };
    };

    // 2 Parallel pMOS Pull-Up Transistors
    this.pmosA = makeTransistor(bx - 0.95, 1.72, nz, 0xeab308);
    this.pmosB = makeTransistor(bx + 0.95, 1.72, nz, 0xeab308);
    this.root.add(makeWire([[bx - 0.95, 2.25, nz], [bx - 0.95, 1.92, nz]], WIRE_COLORS.power, 0.04).mesh);
    this.root.add(makeWire([[bx + 0.95, 2.25, nz], [bx + 0.95, 1.92, nz]], WIRE_COLORS.power, 0.04).mesh);

    // Output Node Y = !(A & B)
    this.nandOutMat = new THREE.MeshBasicMaterial({ color: WIRE_COLORS.data });
    const outNode = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), this.nandOutMat);
    outNode.position.set(bx, 1.28, nz + 0.4);
    this.root.add(outNode);
    this.root.add(makeWire([[bx - 0.95, 1.5, nz], [bx, 1.28, nz], [bx + 0.95, 1.5, nz]], WIRE_COLORS.data, 0.04).mesh);
    this.root.add(makeWire([[bx, 1.28, nz], [bx + 1.9, 1.28, nz]], WIRE_COLORS.data, 0.045).mesh);

    // 2 Series nMOS Pull-Down Transistors
    this.nmosA = makeTransistor(bx, 1.0, nz, 0x16a34a);
    this.nmosB = makeTransistor(bx, 0.65, nz, 0x16a34a);
    this.root.add(makeWire([[bx, 1.28, nz], [bx, 0.42, nz]], WIRE_COLORS.ground, 0.04).mesh);

    this._addLabel('VDD (Pull-Up)', '#facc15', '2× pMOS parallel', [bx - 2.35, 2.3, nz], 5, 5);
    this._addLabel('GND (Pull-Down)', '#22c55e', '2× nMOS seriell', [bx - 2.35, 0.45, nz], 5, 5);
    this._addLabel('Y = ¬(A·B)', '#22d3ee', 'CMOS NAND Output', [bx + 2.15, 1.38, nz], 5, 5);
  }

  _updateNandVisuals() {
    const a = this.nandA ? 1 : 0;
    const b = this.nandB ? 1 : 0;
    const outY = (a && b) ? 0 : 1;
    // pMOS conducts when gate = 0
    this.pmosA.mat.emissiveIntensity = a === 0 ? 1.15 : 0.08;
    this.pmosB.mat.emissiveIntensity = b === 0 ? 1.15 : 0.08;
    // nMOS conducts when gate = 1
    this.nmosA.mat.emissiveIntensity = a === 1 ? 1.15 : 0.08;
    this.nmosB.mat.emissiveIntensity = b === 1 ? 1.15 : 0.08;
    this.nandOutMat.color.setHex(outY ? 0x22d3ee : 0x334155);
  }

  _buildTracePulse() {
    this.pulseGroup = new THREE.Group();
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.42 })
    );
    this.pulseGroup.add(head, halo);
    this.pulseGroup.visible = false;
    this.root.add(this.pulseGroup);
  }

  _buildVrBoard() {
    this.vrCanvas = document.createElement('canvas');
    this.vrCanvas.width = 1024;
    this.vrCanvas.height = 540;
    this.vrCtx = this.vrCanvas.getContext('2d');
    this.vrTex = new THREE.CanvasTexture(this.vrCanvas);
    this.vrTex.colorSpace = THREE.SRGBColorSpace;
    this.vrBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(3.9, 2.05),
      new THREE.MeshBasicMaterial({ map: this.vrTex, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
    );
    this.vrBoard.visible = false;
    this.root.add(this.vrBoard);
    this.lastVrKey = '';
  }

  _updateVrBoard(camera, lang = 'de') {
    const step = TRACE_STEPS[this.traceStep];
    const lvl = PC_LEVELS.find((l) => l.id === this.activeLevel) || PC_LEVELS[0];
    const comp = PC_COMPONENTS[this.selectedId] || PC_COMPONENTS.ram;
    const key = `${this.activeLevel}_${this.traceStep}_${this.selectedId}_${this.thermalMode}_${this.ihsRemoved}_${lang}`;
    if (this.lastVrKey !== key) {
      this.lastVrKey = key;
      const ctx = this.vrCtx;
      const de = lang !== 'en';
      ctx.fillStyle = 'rgba(7, 13, 28, 0.96)';
      ctx.fillRect(0, 0, 1024, 540);
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, 1016, 532);

      const wrap = (text, x, y, maxW, lineH, maxLines = 2) => {
        const words = text.split(' ');
        let ln = '';
        let cy = y;
        let cnt = 0;
        for (const w of words) {
          const test = ln ? `${ln} ${w}` : w;
          if (ctx.measureText(test).width > maxW && ln) {
            ctx.fillText(ln, x, cy);
            cy += lineH;
            cnt++;
            ln = w;
            if (cnt >= maxLines - 1) break;
          } else {
            ln = test;
          }
        }
        if (ln && cnt < maxLines) ctx.fillText(ln, x, cy);
      };

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText(de ? lvl.titleDe : lvl.titleEn, 28, 44);

      // Highlighted Lernziel box
      ctx.fillStyle = 'rgba(14, 165, 233, 0.16)';
      ctx.fillRect(26, 58, 972, 70);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(26, 58, 972, 70);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.fillText(de ? '🎯 Lernziel dieser Ebene' : '🎯 Level Objective', 38, 80);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '17px system-ui, sans-serif';
      wrap(de ? lvl.goalDe : lvl.goalEn, 38, 102, 948, 21, 2);

      ctx.fillStyle = '#f97316';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText(`Trace ${step.id + 1}/8: ${de ? step.shortDe : step.shortEn}  (42 + 58 = 100)`, 28, 162);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '17px system-ui, sans-serif';
      wrap(de ? step.descDe : step.descEn, 28, 188, 968, 22, 2);

      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(`RegWrite=${step.signals.RegWrite}  ALUSrc=${step.signals.ALUSrc}  ALUOp=${step.signals.ALUOp}  MemWrite=${step.signals.MemWrite}`, 28, 232);

      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 21px system-ui, sans-serif';
      ctx.fillText(`${de ? comp.nameDe : comp.nameEn}  ·  ${de ? comp.scaleDe : comp.scaleEn}`, 28, 282);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '17px system-ui, sans-serif';
      wrap(de ? comp.descDe : comp.descEn, 28, 310, 968, 22, 3);

      // Component Merksatz
      ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
      ctx.fillRect(26, 392, 972, 74);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 17px system-ui, sans-serif';
      wrap(`💡 ${de ? 'Merksatz: ' + (comp.learnDe || '') : 'Key takeaway: ' + (comp.learnEn || '')}`, 38, 420, 948, 22, 2);

      ctx.fillStyle = this.thermalMode ? '#f87171' : '#94a3b8';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(`Thermal/Dark-Silicon: ${this.thermalMode ? 'ON (P = α·C·V²·f)' : 'OFF'}   |   IHS: ${this.ihsRemoved ? 'Removed' : 'Mounted'}`, 28, 504);
      this.vrTex.needsUpdate = true;
    }

    const pos = new THREE.Vector3();
    const dir = new THREE.Vector3();
    camera.getWorldPosition(pos);
    camera.getWorldDirection(dir);
    dir.y = 0;
    if (dir.lengthSq() < 0.001) dir.set(0, 0, -1);
    dir.normalize();
    const right = new THREE.Vector3().crossVectors(dir, THREE.Object3D.DEFAULT_UP).normalize();
    this.vrBoard.position.copy(pos).addScaledVector(dir, 4.4).addScaledVector(right, 2.0);
    this.vrBoard.position.y = pos.y + 0.25;
    this.vrBoard.lookAt(pos);
  }

  _syncLabels() {
    const activeNum = PC_LEVELS.find((l) => l.id === this.activeLevel)?.num || 1;
    for (const l of this.labels) {
      const show = this.visible && this.labelsVisible && activeNum >= l.minLevel && activeNum <= l.maxLevel;
      l.obj.visible = show;
      l.el.style.display = show ? '' : 'none';
    }
  }

  _applyThermalMaterials() {
    for (const c of this.coreMeshes) {
      if (this.thermalMode) {
        if (c.isHot) {
          c.mat.color.setHex(0xf97316);
          c.mat.emissive.setHex(0xef4444);
          c.mat.emissiveIntensity = 1.05;
        } else {
          // Dark Silicon: drastically darkened idle cores!
          c.mat.color.setHex(0x090d16);
          c.mat.emissive.setHex(0x000000);
          c.mat.emissiveIntensity = 0.0;
        }
      } else {
        c.mat.color.setHex(c.isHot ? 0x2563eb : 0x1e3a5f);
        c.mat.emissive.setHex(c.isHot ? 0x0ea5e9 : 0x0f172a);
        c.mat.emissiveIntensity = c.isHot ? 0.38 : 0.12;
      }
    }
    for (const cw of this.darkClockWires) {
      cw.mat.color.setHex(this.thermalMode ? 0x1e1633 : WIRE_COLORS.clock);
    }
    for (const pw of this.darkPowerWires) {
      pw.mat.color.setHex(this.thermalMode ? 0x1f1d10 : WIRE_COLORS.power);
    }
  }

  // =========================================================================
  // Public Control API
  // =========================================================================
  setVisible(flag) {
    this.visible = Boolean(flag);
    this.root.visible = this.visible;
    if (!this.visible) this.vrBoard.visible = false;
    this.pulseGroup.visible = this.visible;
    this._syncLabels();
  }

  setLabelsVisible(flag) {
    this.labelsVisible = Boolean(flag);
    this._syncLabels();
  }

  setLevel(levelId, camera, orbit, cameraRig, isVr = false, animate = true) {
    const lvl = PC_LEVELS.find((l) => l.id === levelId) || PC_LEVELS[0];
    this.activeLevel = lvl.id;
    // Automatically lift IHS when inspecting die/core/CMOS levels!
    if (lvl.num >= 3 && !this.ihsRemoved) {
      this.ihsRemoved = true;
    }
    if (isVr && cameraRig) {
      cameraRig.position.set(lvl.camPos[0], Math.max(0.8, lvl.camPos[1] - 2.0), lvl.camPos[2]);
      cameraRig.rotation.set(0, 0, 0);
    } else if (camera && orbit) {
      if (!animate) {
        this.camAnim = null;
        camera.position.set(...lvl.camPos);
        orbit.target.set(...lvl.target);
        orbit.update();
      } else {
        this.camAnim = {
          startPos: camera.position.clone(),
          endPos: new THREE.Vector3(...lvl.camPos),
          startTgt: orbit.target.clone(),
          endTgt: new THREE.Vector3(...lvl.target),
          t: 0,
        };
      }
    }
    this._syncLabels();
  }

  setIhsRemoved(flag) {
    this.ihsRemoved = Boolean(flag);
  }

  setThermalMode(flag) {
    this.thermalMode = Boolean(flag);
    this._applyThermalMaterials();
  }

  setTraceStep(idx) {
    this.traceStep = ((idx % TRACE_STEPS.length) + TRACE_STEPS.length) % TRACE_STEPS.length;
    this.traceProgress = 0;
    const step = TRACE_STEPS[this.traceStep];
    this.selectedId = step.targetId;
    // Light up active orange control wires during Decoder / ALU / Write-Back
    Object.entries(this.ctrlWires).forEach(([k, w]) => {
      const val = step.signals[k];
      const active = val === 1 || (typeof val === 'string' && val !== 'IDLE' && val !== 'FETCH');
      w.mat.color.setHex(active ? 0xfb923c : 0x5c2d10);
    });
  }

  setTracePlaying(flag) {
    this.tracePlaying = Boolean(flag);
  }

  setNandInputs(a, b) {
    this.nandA = a ? 1 : 0;
    this.nandB = b ? 1 : 0;
    this._updateNandVisuals();
  }

  setSelected(componentId) {
    if (PC_COMPONENTS[componentId]) this.selectedId = componentId;
  }

  tick(dt, camera, orbit, isVr, lang = 'de', onTraceAdvance = null) {
    if (!this.visible) return;
    this.timeSec += dt;

    // Smooth IHS Heatspreader lift animation
    const targetIhsY = this.ihsRemoved ? 2.25 : 0.0;
    this.ihsGroup.position.y += (targetIhsY - this.ihsGroup.position.y) * Math.min(1, dt * 6.5);

    // Smooth camera preset easing
    if (this.camAnim && !isVr && camera && orbit) {
      this.camAnim.t = Math.min(1, this.camAnim.t + dt * 1.9);
      const ease = 1 - Math.pow(1 - this.camAnim.t, 3);
      camera.position.lerpVectors(this.camAnim.startPos, this.camAnim.endPos, ease);
      orbit.target.lerpVectors(this.camAnim.startTgt, this.camAnim.endTgt, ease);
      if (this.camAnim.t >= 1) this.camAnim = null;
    }

    // Animated signal pulse along current Trace step waypoints (guard against negative dt!)
    const step = TRACE_STEPS[this.traceStep] || TRACE_STEPS[0];
    this.traceProgress = ((this.traceProgress + Math.max(0, dt) * 0.72) % 1 + 1) % 1;
    const pts = step.pts;
    if (pts && pts.length >= 2) {
      const segs = pts.length - 1;
      const f = this.traceProgress * segs;
      const i0 = Math.max(0, Math.min(segs - 1, Math.floor(f)));
      const alpha = f - i0;
      const p0 = pts[i0];
      const p1 = pts[i0 + 1];
      this.pulseGroup.position.set(
        p0[0] + (p1[0] - p0[0]) * alpha,
        p0[1] + (p1[1] - p0[1]) * alpha + 0.14,
        p0[2] + (p1[2] - p0[2]) * alpha
      );
      this.pulseGroup.visible = true;
    }

    // Trace auto-play
    if (this.tracePlaying) {
      this.traceAccum += dt;
      if (this.traceAccum >= 2.2) {
        this.traceAccum = 0;
        this.setTraceStep(this.traceStep + 1);
        onTraceAdvance?.(this.traceStep);
      }
    }

    // Highlight thermal pulse on hot cores
    if (this.thermalMode) {
      const flicker = 0.88 + 0.25 * Math.sin(this.timeSec * 5.0);
      this.coreMeshes.forEach((c) => {
        if (c.isHot) c.mat.emissiveIntensity = flicker;
      });
    }

    // Quest 3 VR floating monolith
    this.vrBoard.visible = Boolean(isVr);
    if (isVr && camera) this._updateVrBoard(camera, lang);
  }
}
