import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

/**
 * 7 Fly-Through Mathematical Infinite Spaces & Interactive Experiment Labs:
 *   H1–H6 mapped 1:1 to Neighborhood Houses + M7 Mandelbrot & 3D Mandelbulb
 * Each room features:
 *   - Multiple live interactive controls (sliders & buttons)
 *   - One-click dramatic presets ("Experimentier-Presets")
 *   - Live mathematical telemetry readout
 *   - Goal, Legend, Hands-on Experiment, Everyday Life ("Wo im Alltag?"),
 *     Scientific Problem ("Wissenschaftliches Problem"), and Key Takeaway.
 */
export const MATH_ROOMS = [
  {
    id: 'math_house_1',
    houseId: 'house_1',
    houseLabel: 'H1',
    color: '#38bdf8',
    formula: '⟨f, g⟩ = ∫ f(t) g*(t) dt   ·   ‖ψ‖² = ∑|cₙ|² < ∞',
    authorYear: 'David Hilbert (1906) · John von Neumann (1932)',
    defaults: { waveform: 'square', dims: 7, amplitude: 1.0, spin: 0.7 },
    controls: [
      { key: 'waveform', type: 'buttons', labelDe: 'Wellenform f(t)', labelEn: 'Waveform f(t)', options: [['square', 'Rechteck'], ['sawtooth', 'Sägezahn'], ['triangle', 'Dreieck'], ['packet', 'Quanten']] },
      { key: 'dims', type: 'range', labelDe: 'Aktive Dimensionen N', labelEn: 'Active Dimensions N', min: 1, max: 16, step: 1, unit: ' Dim' },
      { key: 'amplitude', type: 'range', labelDe: 'Amplitude / Energie', labelEn: 'Amplitude / Energy', min: 0.4, max: 2.0, step: 0.05, unit: '×' },
      { key: 'spin', type: 'range', labelDe: 'Zustands-Rotation ψ', labelEn: 'State Spin ψ', min: 0, max: 3.0, step: 0.1, unit: '×' },
    ],
    presets: [
      { id: 'sin1', labelDe: '1D Sinus', labelEn: '1D Sine', values: { waveform: 'square', dims: 1, amplitude: 1.2, spin: 0.6 } },
      { id: 'sq7', labelDe: '7D Rechteck', labelEn: '7D Square', values: { waveform: 'square', dims: 7, amplitude: 1.0, spin: 0.8 } },
      { id: 'saw16', labelDe: '16D Sägezahn', labelEn: '16D Sawtooth', values: { waveform: 'sawtooth', dims: 16, amplitude: 1.15, spin: 1.1 } },
      { id: 'qpkt', labelDe: 'Quanten-Paket', labelEn: 'Wave Packet', values: { waveform: 'packet', dims: 12, amplitude: 1.35, spin: 1.8 } },
    ],
    camPos: [16, 8.5, 21],
    target: [0, 1.2, 0],
    titleDe: 'Hilbertraum (ℓ² & L²[0, 2π])',
    titleEn: 'Hilbert Space (ℓ² & L²[0, 2π])',
    shortDe: 'Hilbertraum ℓ²',
    shortEn: 'Hilbert Space ℓ²',
    goalDe: 'Verstehen, wie man mit unendlich vielen Dimensionen genauso geometrisch rechnet wie in 3D — mit Längen, Winkeln und Projektionen.',
    goalEn: 'See how infinite dimensions preserve everyday 3D geometry: lengths, angles, and projections.',
    whatDe: '• Blaue Kugel (‖ψ‖ = 1): Alle normierten Zustände.\n• 16 Achsen (e₁…e₁₆): Leuchten bis N hell auf — Dimensionen > N blenden aus!\n• Gelber Pfeil ψ & Projektions-Perlen: Schatten ⟨f, eₙ⟩ auf jeder Achse.\n• Linker Hilbert-Würfel ∏[0,1/n]: Trotz ∞ Achsen kompakt.\n• Vorne: Cyan-Rekonstruktion vs. rote Zielwelle f(t).',
    whatEn: '• Blue sphere (‖ψ‖=1): Normalized states.\n• 16 axes (e₁…e₁₆): Lit up to N, dimmed above N.\n• Gold arrow ψ & beads: Projections ⟨f, eₙ⟩.\n• Left wireframe Hilbert cube ∏[0,1/n].\n• Front: cyan synthesis vs. red target wave f(t).',
    howDe: 'Wechsle zwischen Rechteck, Sägezahn, Dreieck & Quanten-Paket und schiebe N von 1 auf 16. Du siehst sofort, wie zusätzliche Dimensionen die Welle schärfen und wie die Parseval-Energie sich 100 % annähert.',
    howEn: 'Switch between Square, Sawtooth, Triangle & Wave Packet and slide N from 1 to 16 to watch extra dimensions sharpen the curve and converge toward 100% Parseval energy.',
    everydayDe: 'Jedes MP3-Lied, JPEG-Foto, WLAN-/5G-Signal (OFDM) und jedes Krankenhaus-MRT zerlegt Daten exakt wie die Fourier-Welle vorne in orthogonale Hilbertraum-Basisfunktionen — und wirft unhörbare/unsichtbare Dimensionen einfach weg.',
    everydayEn: 'Every MP3 song, JPEG photo, Wi-Fi/5G OFDM signal, and hospital MRI decomposes waves into orthogonal Hilbert basis functions and compresses tiny dimensions.',
    scienceDe: 'Das Grundgerüst der Quantenmechanik (Schrödinger-Gleichung, Quantencomputer, Spektraltheorie): Elektronen und Qubits sind Vektoren in einem komplexen Hilbertraum, und jede Messung ist eine Projektion auf eine Basisachse.',
    scienceEn: 'Core language of quantum mechanics (Schrödinger equation, quantum computing, spectral theory): qubits are state vectors in Hilbert space and measurements are projections.',
    ahaDe: 'Unendlich viele Achsen bleiben beherrschbar, sobald die Gesamtenergie ∑|cₙ|² endlich ist.',
    ahaEn: 'Infinitely many axes stay manageable whenever total energy ∑|cₙ|² converges.',
  },
  {
    id: 'math_house_2',
    houseId: 'house_2',
    houseLabel: 'H2',
    color: '#c084fc',
    formula: 'ζ(s) = ∑ n⁻ˢ = ∏ (1 − p⁻ˢ)⁻¹   ·   Re(s) = ½',
    authorYear: 'Bernhard Riemann (1859)',
    defaults: { sigma: 0.5, t: 14.13, relief: 1.0 },
    controls: [
      { key: 'sigma', type: 'range', labelDe: 'Realteil σ = Re(s)', labelEn: 'Real part σ = Re(s)', min: 0.08, max: 0.94, step: 0.01, unit: '' },
      { key: 't', type: 'range', labelDe: 'Frequenz t = Im(s)', labelEn: 'Frequency t = Im(s)', min: 6, max: 46, step: 0.05, unit: '' },
      { key: 'relief', type: 'range', labelDe: 'Höhen-Überhöhung', labelEn: 'Terrain Relief', min: 0.45, max: 2.3, step: 0.05, unit: '×' },
    ],
    presets: [
      { id: 'z1', labelDe: 'Nullstelle #1', labelEn: 'Zero #1', values: { sigma: 0.5, t: 14.13, relief: 1.1 } },
      { id: 'z2', labelDe: 'Nullstelle #2', labelEn: 'Zero #2', values: { sigma: 0.5, t: 21.02, relief: 1.1 } },
      { id: 'z4', labelDe: 'Nullstelle #4', labelEn: 'Zero #4', values: { sigma: 0.5, t: 30.42, relief: 1.25 } },
      { id: 'off', labelDe: 'Abseits σ=0,82', labelEn: 'Off-line σ=0.82', values: { sigma: 0.82, t: 14.13, relief: 1.4 } },
    ],
    camPos: [18, 12, 22],
    target: [0, 1.5, 0],
    titleDe: 'Riemannsche Zeta-Landschaft',
    titleEn: 'Riemann Zeta Landscape',
    shortDe: 'Riemann ζ(s)',
    shortEn: 'Riemann ζ(s)',
    goalDe: 'Begreifen, warum die Nullstellen einer komplexen Gebirgslandschaft exakt die verborgene Ordnung der Primzahlen steuern.',
    goalEn: 'See why zeros of a complex terrain encode the hidden distribution of prime numbers.',
    whatDe: '• Farbige 3D-Fläche: Echte Dirichlet-Eta-Berechnung von ζ(σ + it). Höhe = log(1+|ζ|), Farbe = Phase arg(ζ).\n• Rote Mittel-Linie: Kritische Gerade σ = ½.\n• 8 gelbe Diamanten: Erste nicht-trivialen Nullstellen.\n• Helle Messkugel: Dein eigener beweglicher (σ, t)-Sensor!',
    whatEn: '• Colored surface: Authentic Dirichlet eta continuation of ζ(σ+it). Height = log(1+|ζ|), hue = phase.\n• Red line: Critical line σ = ½.\n• 8 yellow diamonds: First non-trivial zeros.\n• Glowing probe orb: Your movable (σ, t) sensor!',
    howDe: 'Bewege σ weg von 0,50 (z. B. Preset „Abseits σ=0,82“): Die Messkugel steigt sofort aus dem Tal auf! Nur exakt auf der roten Linie σ = 0,50 fällt |ζ(s)| in den Diamanten auf Null ab.',
    howEn: 'Move σ away from 0.50 (try “Off-line σ=0.82”): the probe orb immediately climbs off zero! Only on the red spine σ = 0.50 does |ζ(s)| touch zero.',
    everydayDe: 'Jede Online-Banking-Verbindung, HTTPS-Verschlüsselung (RSA) und jeder digitale Ausweis beruht auf der Sicherheit riesiger Primzahlen — deren Verteilung und Test-Algorithmen direkt an der Zeta-Funktion hängen.',
    everydayEn: 'Every HTTPS site, online bank transfer, and RSA key depends on huge prime numbers whose distribution and testing rely on zeta-function theory.',
    scienceDe: 'Das berühmteste ungelöste Problem der Mathematik (1 Mio. $ Millennium-Problem): Die Riemann-Hypothese. Ein Beweis würde das exakte Fehlerglied des Primzahlsatzes und hunderte Sätze der analytischen Zahlentheorie und Quantenchaos-Forschung sichern.',
    scienceEn: 'Mathematics’ most famous open problem ($1M Millennium Prize): proving all non-trivial zeros satisfy Re(s) = ½ connects prime numbers directly to random matrix theory and quantum chaos.',
    ahaDe: 'Die Nullstellen von ζ(s) sind die „Obertöne“, aus denen sich die scheinbar zufällige Treppe der Primzahlen zusammensetzt.',
    ahaEn: 'The zeros of ζ(s) are the harmonics composing the staircase of primes.',
  },
  {
    id: 'math_house_3',
    houseId: 'house_3',
    houseLabel: 'H3',
    color: '#2dd4bf',
    formula: 'ds² = 4 (dx² + dy² + dz²) / (1 − r²)²   ·   K = −1',
    authorYear: 'Lobatschewski · Bolyai · Poincaré (1829–1882)',
    defaults: { boostX: 0, boostY: 0, cellScale: 1.0 },
    controls: [
      { key: 'boostX', type: 'range', labelDe: 'Möbius-Reise X', labelEn: 'Möbius Boost X', min: -0.82, max: 0.82, step: 0.02, unit: '' },
      { key: 'boostY', type: 'range', labelDe: 'Möbius-Reise Y', labelEn: 'Möbius Boost Y', min: -0.82, max: 0.82, step: 0.02, unit: '' },
      { key: 'cellScale', type: 'range', labelDe: 'Zellen-Größe', labelEn: 'Cell Scale', min: 0.4, max: 2.0, step: 0.05, unit: '×' },
    ],
    presets: [
      { id: 'center', labelDe: 'Zentrum', labelEn: 'Center', values: { boostX: 0, boostY: 0, cellScale: 1.0 } },
      { id: 'edgeX', labelDe: 'Rand-Reise X', labelEn: 'Rim Trip X', values: { boostX: 0.68, boostY: 0, cellScale: 1.1 } },
      { id: 'edgeY', labelDe: 'Rand-Reise Y', labelEn: 'Rim Trip Y', values: { boostX: 0, boostY: 0.68, cellScale: 1.1 } },
      { id: 'diag', labelDe: 'Diagonal-Flug', labelEn: 'Diagonal Flight', values: { boostX: -0.54, boostY: 0.54, cellScale: 1.25 } },
    ],
    camPos: [17, 7, 20],
    target: [0, 0, 0],
    titleDe: 'Hyperbolischer Raum (ℍ³ · Poincaré-Kugel)',
    titleEn: 'Hyperbolic Space (ℍ³ · Poincaré Ball)',
    shortDe: 'Hyperbolisch ℍ³',
    shortEn: 'Hyperbolic ℍ³',
    goalDe: 'Hautnah spüren, wie negative Krümmung (K = −1) unendlich viel Platz in einer einzigen Glaskugel erzeugt.',
    goalEn: 'Feel how negative curvature (K = −1) packs exponentially expanding infinite space inside a finite ball.',
    whatDe: '• Türkise Kugelwand S²_∞: Sieht nah aus, liegt aber unendlich weit entfernt.\n• Gelbe/Cyan/Rote Bögen: Echte Geodäten (Hyperparallelen schneiden sich nie).\n• Türkise Oktaeder: Alle im hyperbolischen Maß gleich groß!',
    whatEn: '• Teal rim S²_∞: Looks finite, lies infinitely far away.\n• Yellow/cyan/red arcs: Orthogonal geodesics (never intersecting).\n• Octahedral cells: Equal hyperbolic size everywhere!',
    howDe: 'Ziehe Möbius-Reise X und Y gleichzeitig gegen ±0,7: Wie durch ein Raumschiff-Bullauge blähen sich winzige Rand-Zellen gigantisch auf, während die alten Zellen in der Unendlichkeit verschwinden — der wahre Abstand d_H steigt auf über 2,5!',
    howEn: 'Push Boost X and Y toward ±0.7: tiny rim cells expand dramatically while previous neighbors vanish toward infinity!',
    everydayDe: 'Riesige Stammbäume, Dateisysteme, Internet-Routing (AS-Netzwerke) und moderne Wissensgraphen/KI-Embeddings nutzen hyperbolische Räume (z. B. Poincaré Embeddings), weil ihre Äste dort nicht zusammenstoßen.',
    everydayEn: 'Internet routing tables, biological taxonomy trees, and modern hierarchical AI embeddings use hyperbolic space because branching trees never crowd out.',
    scienceDe: 'Spezielle Relativitätstheorie (der Geschwindigkeitsraum von Lorentz-Transformationen ist exakt ℍ³!), AdS/CFT-Korrespondenz in der Quantengravitation und die Geometrisierung von 3-Mannigfaltigkeiten (Perelman / Thurston).',
    scienceEn: 'Special relativity (Einstein velocity space is literally ℍ³!), AdS/CFT quantum gravity, and Thurston/Perelman 3-manifold geometrization.',
    ahaDe: 'In negativer Krümmung wächst die Fläche eines Kreises nicht quadratisch, sondern exponentiell — ein Paradies für Hierarchien.',
    ahaEn: 'In negative curvature circumference and volume explode exponentially — ideal for trees and hierarchies.',
  },
  {
    id: 'math_house_4',
    houseId: 'house_4',
    houseLabel: 'H4',
    color: '#fbbf24',
    formula: '|x|_p = p⁻ᵛᵖ⁽ˣ⁾   ·   d(x, z) ≤ max(d(x, y), d(y, z))',
    authorYear: 'Kurt Hensel (1897) · Bruhat–Tits (1972)',
    defaults: { prime: 3, numA: 27, numB: 0, spread: 1.0 },
    controls: [
      { key: 'prime', type: 'buttons', labelDe: 'Primzahl p', labelEn: 'Prime p', options: [['2', 'p = 2'], ['3', 'p = 3'], ['5', 'p = 5']] },
      { key: 'numA', type: 'range', labelDe: 'Zahl A (0…81)', labelEn: 'Number A (0…81)', min: 0, max: 81, step: 1, unit: '' },
      { key: 'numB', type: 'range', labelDe: 'Zahl B (0…81)', labelEn: 'Number B (0…81)', min: 0, max: 81, step: 1, unit: '' },
      { key: 'spread', type: 'range', labelDe: 'Baum-Entfaltung', labelEn: 'Tree Spread', min: 0.55, max: 1.75, step: 0.05, unit: '×' },
    ],
    presets: [
      { id: 'near27', labelDe: '27 vs 0 (nah!)', labelEn: '27 vs 0 (close!)', values: { prime: 3, numA: 27, numB: 0, spread: 1.0 } },
      { id: 'tiny81', labelDe: '81 vs 0 (winzig!)', labelEn: '81 vs 0 (tiny!)', values: { prime: 3, numA: 81, numB: 0, spread: 1.2 } },
      { id: 'far', labelDe: '2 vs 1 (weit!)', labelEn: '2 vs 1 (far!)', values: { prime: 3, numA: 2, numB: 1, spread: 1.0 } },
      { id: 'p2', labelDe: 'Binär p=2 (64 vs 0)', labelEn: 'Binary p=2', values: { prime: 2, numA: 64, numB: 0, spread: 1.1 } },
    ],
    camPos: [16, 10, 21],
    target: [0, 1.5, 0],
    titleDe: 'p-adischer Ultrametrischer Raum (ℚ_p)',
    titleEn: 'p-adic Ultrametric Space (ℚ_p)',
    shortDe: 'p-adisch ℚ_p',
    shortEn: 'p-adic ℚ_p',
    goalDe: 'Selbst testen, dass es neben dem gewohnten Zahlenstrahl ℝ ein völlig anderes, ebenso logisches Maß für „Nähe“ gibt.',
    goalEn: 'Test firsthand how p-adic closeness flips everyday intuition completely upside down.',
    whatDe: '• Goldener Bruhat-Tits-Baum: Spaltet sich an jedem Knoten in p Äste.\n• Ringe (Orange/Cyan/Grün): Ultrametrische Kugeln |x|_p ≤ p⁻ᵏ.\n• Rotes Dreieck: Streng gleichschenklig.\n• Leuchtender Abstands-Ring in der Mitte: Schrumpft/wächst live nach |A − B|_p!',
    whatEn: '• Golden Bruhat-Tits tree branching p-ways.\n• Rings: Ultrametric balls |x|_p ≤ p⁻ᵏ.\n• Red triangle: Always isosceles.\n• Center distance ring: Scales live with |A − B|_p!',
    howDe: 'Probiere den live Abstands-Rechner links: Bei p = 3 sind A = 81 und B = 0 auf dem normalen Zahlenstrahl 81 weit auseinander — in ℚ_3 aber nur 1/81 = 0,0123 voneinander entfernt! Bei A = 2, B = 1 beträgt der Abstand dagegen volle 1,0.',
    howEn: 'Try the live distance comparator: for p = 3, A = 81 and B = 0 are 81 apart on ℝ, yet only 1/81 = 0.0123 apart in ℚ_3! Meanwhile 2 vs. 1 sits a full 1.0 apart.',
    everydayDe: 'Binäre Zweierkomplement-Arithmetik in jeder CPU (p = 2!), Fehlerkorrektur-Codes in Festplatten/QR-Codes und hierarchische Cluster-Analysen (Ultrametrische Bäume in Biologie & Genetik) folgen exakt diesem Prinzip.',
    everydayEn: 'Computer two’s-complement integer arithmetic (literally 2-adic!), hierarchical clustering in genomics, and error-correcting codes rely on ultrametric distances.',
    scienceDe: 'Unverzichtbar für moderne Zahlentheorie: Der Beweis von Fermats letztem Satz (Andrew Wiles), Birch-und-Swinnerton-Dyer-Vermutung (Millennium-Problem), Elliptische-Kurven-Kryptografie und p-adische Stringtheorie.',
    scienceEn: 'Crucial in Andrew Wiles’ proof of Fermat’s Last Theorem, the Birch–Swinnerton-Dyer Millennium Problem, elliptic-curve cryptography, and p-adic physics.',
    ahaDe: 'In ℚ_p gilt: Zwei Zahlen sind nah, wenn ihre Differenz durch viele Faktoren p teilbar ist — egal wie riesig sie aussehen.',
    ahaEn: 'In ℚ_p two numbers are close when p divides their difference many times — regardless of ordinary size.',
  },
  {
    id: 'math_house_5',
    houseId: 'house_5',
    houseLabel: 'H5',
    color: '#fb7185',
    formula: 'S¹ ↪ S³ → S²   ·   π(x,y,z,w) = (x,y,z) / (1 − w)',
    authorYear: 'Heinz Hopf (1931)',
    defaults: { zwAngle: 24, xwAngle: 0, shells: 3, poleZoom: 1.38 },
    controls: [
      { key: 'zwAngle', type: 'range', labelDe: '4D-Drehung (zw)', labelEn: '4D Spin (zw)', min: 0, max: 360, step: 2, unit: '°' },
      { key: 'xwAngle', type: 'range', labelDe: '4D-Drehung (xw)', labelEn: '4D Spin (xw)', min: 0, max: 360, step: 2, unit: '°' },
      { key: 'shells', type: 'buttons', labelDe: 'Clifford-Schalen', labelEn: 'Clifford Shells', options: [['1', '1 Schale'], ['2', '2 Schalen'], ['3', '3 Schalen']] },
      { key: 'poleZoom', type: 'range', labelDe: 'Pol-Abstand (1−w)', labelEn: 'Pole Proximity', min: 1.08, max: 2.2, step: 0.02, unit: '' },
    ],
    presets: [
      { id: 'classic', labelDe: 'Klassisch', labelEn: 'Classic', values: { zwAngle: 24, xwAngle: 0, shells: 3, poleZoom: 1.38 } },
      { id: 'insideout', labelDe: 'Umstülpen 90°', labelEn: 'Inside-Out 90°', values: { zwAngle: 90, xwAngle: 35, shells: 2, poleZoom: 1.28 } },
      { id: 'twist', labelDe: 'Doppel-4D-Twist', labelEn: 'Dual 4D Twist', values: { zwAngle: 145, xwAngle: 120, shells: 3, poleZoom: 1.45 } },
      { id: 'pole', labelDe: 'Pol-Explosion', labelEn: 'Pole Bloom', values: { zwAngle: 60, xwAngle: 45, shells: 3, poleZoom: 1.09 } },
    ],
    camPos: [16, 7.5, 21],
    target: [0, 0, 0],
    titleDe: '4D-Hopf-Faserung & Clifford-Torus',
    titleEn: '4D Hopf Fibration & Clifford Torus',
    shortDe: '4D Hopf S³→S²',
    shortEn: '4D Hopf S³→S²',
    goalDe: 'Intuitiv erleben, wie man ein echtes 4-dimensionales Objekt (S³) dreht und umstülpt — sichtbar durch 48 verkettete Ringe.',
    goalEn: 'Directly manipulate a genuine 4D hypersphere (S³) projected into 3D as 48 linked Villarceau rings.',
    whatDe: '• Cyan, Rosa, Gold: 3 geschachtelte Clifford-Tori voller paarweise verketteter Kreise.\n• Weiße Achse: Die unendliche Faser am Projektionspol.\n• Jede einzelne Schleife ist in 4D völlig kreisförmig — erst die Projektion nach 3D dehnt polnahe Ringe riesig aus!',
    whatEn: '• Cyan/rose/gold: 3 nested Clifford tori of linked circles.\n• White axis: Infinite fiber at the projection pole.\n• Every fiber is a true circle in 4D; stereographic projection magnifies rings near the pole.',
    howDe: 'Probiere beide 4D-Drehwinkel (zw & xw) und verringere Pol-Abstand auf 1,08: Du siehst, wie sich ganze Ring-Familien dramatisch über den gesamten Raum auffächern, ohne dass sich jemals zwei Ringe berühren!',
    howEn: 'Rotate both 4D angles (zw & xw) and pull Pole Proximity down to 1.08 to watch ring families bloom across space without ever intersecting!',
    everydayDe: '3D-Rotationen in Spielen, Drohnen, Industrierobotern und Raumfahrt-Navigation (Quaternionen — ohne „Gimbal Lock“!) sind exakt Punkte auf der 3-Sphäre S³.',
    everydayEn: 'Gimbal-lock-free 3D rotations in game engines, drones, robotics, and spacecraft attitude control (quaternions) literally live on the 3-sphere S³.',
    scienceDe: 'Ein einzelnes Quanten-Qubit beschreibt genau die Hopf-Faserung (Bloch-Kugel S² + globale Phase S¹). Zudem taucht sie bei magnetischen Dirac-Monopolen, optischen Skyrmionen und in der Eichfeldtheorie auf.',
    scienceEn: 'Every quantum qubit lives on the Hopf fibration (Bloch sphere S² + phase S¹), alongside Dirac monopoles, optical skyrmions, and Yang–Mills gauge theory.',
    ahaDe: 'Die vierte Dimension ist wie ein Knoten-Raum: Man kann Dinge nahtlos umstülpen, die in 3D für immer feststecken.',
    ahaEn: 'Four dimensions give shapes room to flip inside-out cleanly without ever colliding.',
  },
  {
    id: 'math_house_6',
    houseId: 'house_6',
    houseLabel: 'H6',
    color: '#34d399',
    formula: 'ℵ₀ = |ℕ| < 𝔠 = |ℝ|   ·   Vₙ = (20/27)ⁿ → 0,  Aₙ → ∞',
    authorYear: 'Georg Cantor (1891) · Karl Menger (1926)',
    defaults: { depth: 3, explode: 0.0, diagShift: 1 },
    controls: [
      { key: 'depth', type: 'buttons', labelDe: 'Menger-Stufe', labelEn: 'Menger Depth', options: [['1', '1 (20)'], ['2', '2 (400)'], ['3', '3 (8.000)']] },
      { key: 'explode', type: 'range', labelDe: 'Tunnel-Explosion', labelEn: 'Tunnel Explode', min: 0, max: 1.5, step: 0.05, unit: '×' },
      { key: 'diagShift', type: 'range', labelDe: 'Cantor-Ziffer +Δ', labelEn: 'Cantor Shift +Δ', min: 1, max: 9, step: 1, unit: '' },
    ],
    presets: [
      { id: 'solid3', labelDe: 'Kompakt (8.000)', labelEn: 'Compact (8k)', values: { depth: 3, explode: 0, diagShift: 1 } },
      { id: 'exp', labelDe: 'Explodiert', labelEn: 'Exploded', values: { depth: 3, explode: 0.85, diagShift: 3 } },
      { id: 'mid2', labelDe: 'Stufe 2 (400)', labelEn: 'Depth 2 (400)', values: { depth: 2, explode: 0.35, diagShift: 5 } },
    ],
    camPos: [14, 7.5, 22],
    target: [0, 0.5, 0],
    titleDe: 'Cantors Unendlichkeiten & Menger-Schwamm',
    titleEn: 'Cantor Infinities & Menger Sponge',
    shortDe: 'Cantor & Menger',
    shortEn: 'Cantor & Menger',
    goalDe: 'Begreifen, dass Unendlichkeiten verschieden groß sind (ℵ₀ < 𝔠) und wie Fraktale unendliche Oberfläche bei Volumen Null erzeugen.',
    goalEn: 'Grasp distinct sizes of infinity (ℵ₀ < 𝔠) and infinite surface area with zero volume.',
    whatDe: '• Linke Matrix: Cantors Diagonalbeweis mit Magenta-Strahl.\n• Rechter Menger-Schwamm: Stufe 1/2/3 = 20 / 400 / 8.000 echte Einzelwürfel in einem einzigen InstancedMesh!',
    whatEn: '• Left matrix: Cantor diagonal proof.\n• Right Menger Sponge: 20 / 400 / 8,000 cubes in one InstancedMesh draw call!',
    howDe: 'Ziehe „Tunnel-Explosion“ auf 0,85 und fliege direkt zwischen die 8.000 schwebenden Würfel! Mit „Cantor-Ziffer +Δ“ veränderst du live jede Diagonalziffer und siehst in der Telemetrie links sofort eine brandneue, in keiner Liste vorhandene reelle Zahl r*.',
    howEn: 'Drag “Tunnel Explode” to 0.85 and fly right inside the 8,000 cubes! Adjust “Cantor Shift +Δ” to generate a brand-new missing real number r* live.',
    everydayDe: 'Fraktale Geometrie steckt in kompakten Smartphone-/5G-Antennen (viele Bänder auf kleinster Fläche), in der Medizin (Lungen- & Blutgefäß-Verästelung maximiert Austauschfläche!) sowie in Computergrafik (Prozedurale Felsen, Wolken & Pflanzen).',
    everydayEn: 'Compact multi-band smartphone antennas, human lung alveoli (maximizing oxygen exchange area), and procedural CGI terrains use fractal geometry.',
    scienceDe: 'Cantors Diagonalverfahren wurde direkt von Kurt Gödel (Unvollständigkeitssatz) und Alan Turing (Halteproblem — Beweis, dass manche Computer-Probleme prinzipiell unlösbar sind!) übernommen.',
    scienceEn: 'Cantor’s diagonal trick directly powers Gödel’s incompleteness theorem and Turing’s proof that the halting problem is uncomputable.',
    ahaDe: 'Selbst ein unendlich stark vergrößerter Schwamm besteht fast nur aus Luft — doch seine Innenfläche wächst über jede Grenze.',
    ahaEn: 'An infinitely refined sponge contains almost zero solid material — yet infinite interior surface area.',
  },
  {
    id: 'math_mandelbrot',
    houseId: null,
    houseLabel: 'M7',
    color: '#f472b6',
    formula: 'zₙ₊₁ = zₙ² + c   ·   3D Mandelbulb: rᵖ(sin pθ cos pφ, sin pθ sin pφ, cos pθ)',
    authorYear: 'Benoît Mandelbrot (1980) · Gaston Julia (1918)',
    defaults: { zoom: 0.4, power: 8, iters: 88, colorPhase: 0.4, julia: 0, cx: -0.5, cy: 0.0 },
    controls: [
      { key: 'zoom', type: 'range', labelDe: 'Deep-Zoom (2ˣ)', labelEn: 'Deep Zoom (2ˣ)', min: 0, max: 11.5, step: 0.08, unit: ' exp' },
      { key: 'power', type: 'range', labelDe: '3D Mandelbulb-Potenz p', labelEn: '3D Mandelbulb Power p', min: 2, max: 10, step: 0.5, unit: '' },
      { key: 'iters', type: 'range', labelDe: 'Detail-Iterationen', labelEn: 'Iteration Detail', min: 24, max: 160, step: 4, unit: '' },
      { key: 'colorPhase', type: 'range', labelDe: 'Neon-Farbpalette', labelEn: 'Color Phase', min: 0, max: 6.28, step: 0.08, unit: ' rad' },
      { key: 'julia', type: 'buttons', labelDe: 'Menge / Morph', labelEn: 'Set Mode', options: [['0', 'Mandelbrot'], ['1', 'Julia-Set']] },
    ],
    presets: [
      { id: 'overview', labelDe: 'Übersicht', labelEn: 'Overview', values: { zoom: 0.4, power: 8, iters: 88, colorPhase: 0.4, julia: 0, cx: -0.5, cy: 0.0 } },
      { id: 'seahorse', labelDe: 'Seepferdchen-Tal', labelEn: 'Seahorse Valley', values: { zoom: 6.8, power: 8, iters: 136, colorPhase: 1.5, julia: 0, cx: -0.7453, cy: 0.1127 } },
      { id: 'elephant', labelDe: 'Elefanten-Tal', labelEn: 'Elephant Valley', values: { zoom: 5.8, power: 6, iters: 120, colorPhase: 3.1, julia: 0, cx: 0.2817, cy: 0.01 } },
      { id: 'spiral', labelDe: 'Doppel-Spirale', labelEn: 'Double Spiral', values: { zoom: 7.4, power: 9, iters: 148, colorPhase: 4.8, julia: 0, cx: -0.76157, cy: -0.08475 } },
      { id: 'julia', labelDe: 'Julia-Kristall', labelEn: 'Julia Crystal', values: { zoom: 0.5, power: 4, iters: 112, colorPhase: 2.3, julia: 1, cx: -0.7269, cy: 0.1889 } },
    ],
    camPos: [0, 8.2, 16.5],
    target: [0, 0.8, 0],
    titleDe: 'Mandelbrot-Deep-Zoom & 3D-Mandelbulb',
    titleEn: 'Mandelbrot Deep-Zoom & 3D Mandelbulb',
    shortDe: 'Mandelbrot ∞',
    shortEn: 'Mandelbrot ∞',
    goalDe: 'Selbst erleben, wie eine winzige Gleichung (z² + c) unendlich komplexe, selbstähnliche Welten ohne jedes vorgezeichnete Detail erzeugt.',
    goalEn: 'Witness a tiny rule (z² + c) unleash infinitely intricate, self-similar worlds at every zoom scale.',
    whatDe: '• Schwebende 3D-Skulptur: Echte Echtzeit-Raymarching-Mandelbulb (rᵖ in GLSL) — du kannst sogar mitten hinein fliegen!\n• Leuchtender Boden-Canyon: Live-GPU-Mandelbrot- oder Julia-Menge mit echtem Tiefen-Zoom (bis > 2.800×).\n• Goldene 3D-Bahnkurve: Zeigt den Orbit z₀ → z₁ → z₂ … für den Zentrumspunkt c.',
    whatEn: '• Floating 3D sculpture: Real-time GLSL raymarched Mandelbulb (rᵖ) you can fly inside!\n• Luminous floor canyon: Live GPU Mandelbrot / Julia deep-zoom (>2,800×).\n• Gold trajectory: Live orbit z₀ → z₁ → z₂ … of target point c.',
    howDe: 'Klicke „Seepferdchen-Tal“ oder „Doppel-Spirale“ und ziehe Deep-Zoom auf 10+ — oder schalte „Autopilot / Auto-Dive“ ein und fliege frei durch die 3D-Mandelbulb! Mit „Potenz p“ verformst du die 3D-Knospe von 2 (Kugel) über 4 (Kristall) bis 10 (Seeigel).',
    howEn: 'Tap “Seahorse Valley” or “Double Spiral” and drag Deep-Zoom past 10 — or turn on Auto-Fly! Adjust Power p from 2 to 10 to sculpt the 3D Mandelbulb.',
    everydayDe: 'Küstenlinien, Blumenkohl (Romanesco), Blitze, Flussdeltas, Rauchschwaden, Wolkenränder und sogar Aktienkurs-Ausschläge zeigen selbstähnliche fraktale Muster. Videospiele und Filme nutzen fraktales Rauschen (Perlin/fBm) für realistische Berge & Texturen.',
    everydayEn: 'Coastlines, Romanesco broccoli, lightning bolts, river deltas, clouds, and procedural CGI landscapes all follow self-similar fractal geometry.',
    scienceDe: 'Chaostheorie & Dynamische Systeme: Die Grenze der Mandelbrot-Menge ist der empfindlichste „Phasenübergang“ der Mathematik — sie hilft zu verstehen, wann Wettervorhersagen, Planetenbahnen, Herzrhythmus oder chemische Reaktionen stabil bleiben oder ins Chaos kippen.',
    scienceEn: 'Chaos theory & dynamical systems: the Mandelbrot boundary marks the razor edge between stability and chaos — modeling weather predictability, cardiac rhythms, and orbital resonances.',
    ahaDe: 'Die komplexeste Struktur der Mathematik steckt in gerade einmal 8 Zeichen: z → z² + c.',
    ahaEn: 'The richest structure in mathematics hides inside eight characters: z → z² + c.',
  },
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cDiv(ar, ai, br, bi) {
  const d = br * br + bi * bi;
  if (d < 1e-12) return [0, 0];
  return [(ar * br + ai * bi) / d, (ai * br - ar * bi) / d];
}

function zetaApprox(sigma, t, terms = 48) {
  let er = 0;
  let ei = 0;
  for (let n = 1; n <= terms; n++) {
    const sign = (n & 1) === 1 ? 1 : -1;
    const mag = sign * Math.pow(n, -sigma);
    const ang = -t * Math.log(n);
    er += mag * Math.cos(ang);
    ei += mag * Math.sin(ang);
  }
  const omSigma = 1 - sigma;
  const pMag = Math.pow(2, omSigma);
  const pAng = -t * Math.LN2;
  const dr = 1 - pMag * Math.cos(pAng);
  const di = -pMag * Math.sin(pAng);
  return cDiv(er, ei, dr, di);
}

/** p-adic valuation v_p(n) for positive integers */
function padicNorm(diff, p) {
  const n = Math.abs(Math.round(diff));
  if (n === 0) return { v: Infinity, norm: 0, label: '0' };
  let x = n;
  let v = 0;
  while (x % p === 0 && v < 12) {
    x /= p;
    v++;
  }
  return { v, norm: Math.pow(p, -v), label: v === 0 ? '1' : `1/${Math.pow(p, v)}` };
}

function makeLabel(text, accentColor = '#38bdf8', sub = '') {
  const el = document.createElement('div');
  el.className = 'math-label';
  el.style.borderColor = accentColor;
  el.innerHTML = `<strong>${text}</strong>${sub ? `<span>${sub}</span>` : ''}`;
  const obj = new CSS2DObject(el);
  return { obj, el };
}

function makeTubeFromPoints(points, radius, mat, tubularSegments = 64, radialSegments = 8, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points, closed);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, closed);
  return new THREE.Mesh(geo, mat);
}

function mobiusAdd(v, b) {
  const b2 = b.lengthSq();
  const v2 = v.lengthSq();
  const vb = v.dot(b);
  const denom = Math.max(0.0001, 1 + 2 * vb + b2 * v2);
  const c1 = (1 + 2 * vb + v2) / denom;
  const c2 = (1 - b2) / denom;
  return new THREE.Vector3().addScaledVector(b, c1).addScaledVector(v, c2);
}

function primeFromVal(val) {
  const v = Math.round(Number(val));
  if (v <= 2) return 2;
  if (v <= 3) return 3;
  return 5;
}

export class MathSpacesScene {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.visible = false;
    this.scene.add(this.root);

    this.visible = false;
    this.labelsVisible = true;
    this.activeRoomId = 'math_house_1';
    this.autoFly = false;
    this.timeSec = 0;

    this.stateByRoom = {};
    MATH_ROOMS.forEach((r) => {
      this.stateByRoom[r.id] = { ...r.defaults };
    });

    this.roomGroups = new Map();
    this.roomLabels = new Map();
    this.roomAnim = {};
    this.interactables = [];

    this._buildCosmicEnvironment();
    this._buildVrBoard();
    this._buildHilbertRoom();
    this._buildRiemannRoom();
    this._buildHyperbolicRoom();
    this._buildPadicRoom(3);
    this._buildHopfRoom();
    this._buildCantorMengerRoom(3);
    this._buildMandelbrotRoom();

    this._syncVisibility();
  }

  getRoomMeta(roomId = this.activeRoomId) {
    return MATH_ROOMS.find((r) => r.id === roomId) || MATH_ROOMS[0];
  }

  getRoomState(roomId = this.activeRoomId) {
    return { ...(this.stateByRoom[roomId] || this.getRoomMeta(roomId).defaults) };
  }

  /** Backward-compatible single value accessor for VR buttons */
  getParam(roomId = this.activeRoomId) {
    const meta = this.getRoomMeta(roomId);
    const firstRange = meta.controls.find((c) => c.type === 'range');
    return firstRange ? this.stateByRoom[roomId][firstRange.key] : 0;
  }

  setParam(val, roomId = this.activeRoomId) {
    const meta = this.getRoomMeta(roomId);
    const firstRange = meta.controls.find((c) => c.type === 'range');
    if (firstRange) this.setControl(firstRange.key, val, roomId);
  }

  _registerLabel(roomId, obj, el, pos) {
    obj.position.set(pos[0], pos[1], pos[2]);
    this.roomGroups.get(roomId).add(obj);
    if (!this.roomLabels.has(roomId)) this.roomLabels.set(roomId, []);
    this.roomLabels.get(roomId).push({ obj, el });
  }

  _makeRoomGroup(roomId) {
    const g = new THREE.Group();
    g.visible = false;
    this.root.add(g);
    this.roomGroups.set(roomId, g);
    this.roomLabels.set(roomId, []);
    return g;
  }

  _buildCosmicEnvironment() {
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        void main() {
          float y = vDir.y * 0.5 + 0.5;
          vec3 low = vec3(0.02, 0.035, 0.10);
          vec3 mid = vec3(0.035, 0.07, 0.17);
          vec3 hi = vec3(0.015, 0.025, 0.08);
          vec3 col = mix(low, mid, smoothstep(0.0, 0.52, y));
          col = mix(col, hi, smoothstep(0.52, 1.0, y));
          float band = exp(-pow((vDir.y + vDir.x * 0.35) * 4.5, 2.0));
          col += vec3(0.03, 0.05, 0.12) * band;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.root.add(new THREE.Mesh(new THREE.SphereGeometry(220, 28, 16), skyMat));

    const rand = mulberry32(314159);
    const count = 2200;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [
      new THREE.Color(0xe2e8f0),
      new THREE.Color(0x7dd3fc),
      new THREE.Color(0xc4b5fd),
      new THREE.Color(0xfde68a),
    ];
    for (let i = 0; i < count; i++) {
      const r = 65 + rand() * 110;
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph);
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const c = palette[Math.floor(rand() * palette.length)];
      const br = 0.55 + rand() * 0.45;
      col[i * 3] = c.r * br;
      col[i * 3 + 1] = c.g * br;
      col[i * 3 + 2] = c.b * br;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.root.add(new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ size: 0.42, vertexColors: true, transparent: true, opacity: 0.88, depthWrite: false })
    ));

    const floorGroup = new THREE.Group();
    floorGroup.position.y = -11.5;
    [8, 16, 26, 38].forEach((rad, i) => {
      floorGroup.add(new THREE.Mesh(
        new THREE.RingGeometry(rad - 0.06, rad + 0.06, 96).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.16 - i * 0.025, side: THREE.DoubleSide })
      ));
    });
    floorGroup.add(new THREE.PolarGridHelper(32, 12, 6, 48, 0x1e3a5f, 0x172554));
    this.root.add(floorGroup);

    this.root.add(new THREE.AmbientLight(0x94a3b8, 0.55));
    const key = new THREE.DirectionalLight(0xe0f2fe, 1.35);
    key.position.set(18, 28, 20);
    this.root.add(key);

    const cyanPt = new THREE.PointLight(0x38bdf8, 45, 70, 1.5);
    cyanPt.position.set(-14, 9, 12);
    this.root.add(cyanPt);

    const violetPt = new THREE.PointLight(0xa855f7, 38, 70, 1.5);
    violetPt.position.set(15, 7, -12);
    this.root.add(violetPt);

    const goldPt = new THREE.PointLight(0xfbbf24, 24, 55, 1.5);
    goldPt.position.set(0, -5, 14);
    this.root.add(goldPt);
  }

  _buildVrBoard() {
    this.vrCanvas = document.createElement('canvas');
    this.vrCanvas.width = 1024;
    this.vrCanvas.height = 600;
    this.vrCtx = this.vrCanvas.getContext('2d');
    this.vrTex = new THREE.CanvasTexture(this.vrCanvas);
    this.vrTex.colorSpace = THREE.SRGBColorSpace;
    this.vrBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 2.46),
      new THREE.MeshBasicMaterial({ map: this.vrTex, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
    );
    this.vrBoard.visible = false;
    this.root.add(this.vrBoard);
    this.lastVrKey = '';
  }

  _updateVrBoard(camera, lang = 'de') {
    const meta = this.getRoomMeta();
    const st = this.stateByRoom[meta.id];
    const key = `${meta.id}_${lang}_${JSON.stringify(st)}`;
    if (this.lastVrKey !== key) {
      this.lastVrKey = key;
      const ctx = this.vrCtx;
      const de = lang !== 'en';
      ctx.fillStyle = 'rgba(7, 13, 28, 0.96)';
      ctx.fillRect(0, 0, 1024, 600);
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, 1016, 592);

      const wrap = (text, x, y, maxW, lineH, maxLines = 2) => {
        const clean = text.replace(/\n/g, ' ');
        const words = clean.split(' ');
        let line = '';
        let cy = y;
        let ln = 0;
        for (const w of words) {
          const test = line ? `${line} ${w}` : w;
          if (ctx.measureText(test).width > maxW && line) {
            ctx.fillText(line, x, cy);
            cy += lineH;
            ln++;
            line = w;
            if (ln >= maxLines - 1) break;
          } else {
            line = test;
          }
        }
        if (line && ln < maxLines) ctx.fillText(line, x, cy);
      };

      ctx.fillStyle = meta.color;
      ctx.font = 'bold 28px system-ui, sans-serif';
      ctx.fillText(`${meta.houseLabel} · ${de ? meta.titleDe : meta.titleEn}`, 28, 44);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(meta.formula, 28, 78);

      const tel = this.getTelemetry(meta.id, lang);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.fillRect(28, 92, 968, 42);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(tel.map((x) => `${x.label}: ${x.value}`).join('   |   '), 40, 119);

      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(de ? '🎯 Lernziel' : '🎯 Objective', 28, 166);
      ctx.font = '17px system-ui, sans-serif';
      ctx.fillStyle = '#f8fafc';
      wrap(de ? meta.goalDe : meta.goalEn, 28, 190, 968, 22, 2);

      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillStyle = '#34d399';
      ctx.fillText(de ? '🌍 Wo im Alltag?' : '🌍 Everyday Life', 28, 254);
      ctx.font = '17px system-ui, sans-serif';
      ctx.fillStyle = '#e2e8f0';
      wrap(de ? meta.everydayDe : meta.everydayEn, 28, 278, 968, 22, 3);

      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillStyle = '#c084fc';
      ctx.fillText(de ? '🔬 Wissenschaftliches Problem' : '🔬 Scientific Problem', 28, 366);
      ctx.font = '17px system-ui, sans-serif';
      ctx.fillStyle = '#e2e8f0';
      wrap(de ? meta.scienceDe : meta.scienceEn, 28, 390, 968, 22, 3);

      ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
      ctx.fillRect(28, 492, 968, 72);
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillStyle = '#fde047';
      wrap(`💡 ${de ? 'Merksatz: ' + meta.ahaDe : 'Takeaway: ' + meta.ahaEn}`, 42, 524, 940, 24, 2);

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
    this.vrBoard.position.copy(pos).addScaledVector(dir, 5.2).addScaledVector(right, 2.4);
    this.vrBoard.position.y = pos.y + 0.35;
    this.vrBoard.lookAt(pos);
  }

  // =========================================================================
  // ROOM 1 (H1): Hilbertraum ℓ² & L²[0, 2π]
  // =========================================================================
  _buildHilbertRoom() {
    const id = 'math_house_1';
    const g = this._makeRoomGroup(id);

    const unitSphere = new THREE.Mesh(
      new THREE.SphereGeometry(5.6, 36, 24),
      new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.11, roughness: 0.1, depthWrite: false })
    );
    g.add(unitSphere);
    g.add(new THREE.Mesh(
      new THREE.SphereGeometry(5.62, 24, 14),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.14 })
    ));

    const basisDirs = [];
    const projBeams = [];
    const axisObjects = [];
    const basisColors = [0x38bdf8, 0x22d3ee, 0x818cf8, 0xa855f7, 0x34d399, 0xfbbf24, 0xfb7185, 0x60a5fa];
    for (let n = 0; n < 16; n++) {
      let dir;
      if (n === 0) dir = new THREE.Vector3(1, 0, 0);
      else if (n === 1) dir = new THREE.Vector3(0, 1, 0);
      else if (n === 2) dir = new THREE.Vector3(0, 0, 1);
      else {
        const y = 1 - ((n - 2.5) / 14) * 2;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const th = n * 2.3999632;
        dir = new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r).normalize();
      }
      basisDirs.push(dir);
      const col = basisColors[n % basisColors.length];
      const len = n < 3 ? 13.5 : 10.5 - (n - 3) * 0.25;
      const lineMat = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: n < 3 ? 0.92 : 0.46 });
      const axisLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([dir.clone().multiplyScalar(-len * 0.4), dir.clone().multiplyScalar(len)]),
        lineMat
      );
      g.add(axisLine);

      const tipMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 1.0 });
      const tip = new THREE.Mesh(new THREE.SphereGeometry(n < 3 ? 0.26 : 0.14, 12, 12), tipMat);
      tip.position.copy(dir).multiplyScalar(len);
      g.add(tip);

      let waveLine = null;
      if (n < 6) {
        const perp = new THREE.Vector3(0, 1, 0);
        if (Math.abs(dir.dot(perp)) > 0.9) perp.set(1, 0, 0);
        perp.cross(dir).normalize();
        const wavePts = [];
        const freq = n + 1;
        for (let k = 0; k <= 40; k++) {
          const u = (k / 40) * 10.5;
          const amp = (1.15 / (0.65 + n * 0.45)) * Math.sin((u / 10.5) * Math.PI * 2 * freq);
          wavePts.push(dir.clone().multiplyScalar(u).addScaledVector(perp, amp));
        }
        waveLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(wavePts),
          new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.55 })
        );
        g.add(waveLine);
      }

      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      g.add(bead);
      projBeams.push({ bead, dir, n });
      axisObjects.push({ lineMat, tipMat, waveLine, n });
    }

    const cubeGroup = new THREE.Group();
    for (let k = 1; k <= 7; k++) {
      const s = 5.4 / Math.pow(k, 0.72);
      const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(s, s * (1 - k * 0.08), s * (1 - k * 0.05)));
      const cube = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25 + (1 - k / 8) * 0.45 })
      );
      cube.position.set(-7.5 + k * 0.5, -3.5 + k * 0.25, -4.5 + k * 0.45);
      cube.rotation.set(k * 0.12, k * 0.2, 0);
      cubeGroup.add(cube);
    }
    g.add(cubeGroup);

    const psiArrow = new THREE.ArrowHelper(new THREE.Vector3(0.55, 0.65, 0.52).normalize(), new THREE.Vector3(0, 0, 0), 5.6, 0xfbbf24, 0.7, 0.36);
    g.add(psiArrow);

    const count = 140;
    const fourierGeo = new THREE.BufferGeometry();
    fourierGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const fourierLine = new THREE.Line(fourierGeo, new THREE.LineBasicMaterial({ color: 0x22d3ee }));
    fourierLine.position.set(0, -6.2, 7.2);
    g.add(fourierLine);

    const targetGeo = new THREE.BufferGeometry();
    targetGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const targetLine = new THREE.Line(targetGeo, new THREE.LineBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.55 }));
    targetLine.position.copy(fourierLine.position);
    g.add(targetLine);

    const lbls = [
      ['e₁ (x)', '#38bdf8', '1. Basisvektor', [13.9, 0.4, 0]],
      ['e₂ (y)', '#22d3ee', '2. Basisvektor', [0, 14.0, 0]],
      ['e₃ (z)', '#818cf8', '3. Basisvektor', [0, 0.4, 13.9]],
      ['e₄…e₁₆', '#a855f7', '∞ orthogonale Achsen', [-9.5, 6.2, -5.8]],
      ['‖ψ‖ = 1', '#fbbf24', 'Einheitskugel im L²', [3.2, 4.9, 3.0]],
      ['⟨f, eₙ⟩', '#fef08a', 'Skalarprodukt-Projektion', [5.8, 0.8, 0]],
      ['Hilbert-Würfel ∏[0,1/n]', '#38bdf8', 'kompakt in ℓ²', [-6.8, -1.6, -3.5]],
      ['∑ |cₙ|² < ∞', '#22d3ee', 'Live Fourier-Synthese', [0, -3.5, 7.6]],
    ];
    for (const [tx, col, sub, p] of lbls) {
      const l = makeLabel(tx, col, sub);
      this._registerLabel(id, l.obj, l.el, p);
    }

    this.roomAnim[id] = { unitSphere, cubeGroup, psiArrow, projBeams, axisObjects, fourierGeo, targetGeo };
    this._updateHilbertVisuals();
  }

  _updateHilbertVisuals() {
    const a = this.roomAnim['math_house_1'];
    if (!a) return;
    const st = this.stateByRoom['math_house_1'];
    const N = Math.max(1, Math.min(16, Math.round(st.dims)));
    const amp = Number(st.amplitude || 1.0);
    const wf = st.waveform || 'square';

    a.axisObjects.forEach((ax) => {
      const active = ax.n < N;
      ax.lineMat.opacity = active ? 0.92 : 0.12;
      ax.tipMat.opacity = active ? 1.0 : 0.16;
      if (ax.waveLine) ax.waveLine.visible = active;
    });

    const fPos = a.fourierGeo.attributes.position.array;
    const tPos = a.targetGeo.attributes.position.array;
    const count = fPos.length / 3;
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      const t = u * Math.PI * 2;
      let y = 0;
      let yTarget = 0;
      if (wf === 'square') {
        yTarget = Math.sin(t) >= 0 ? 1.0 : -1.0;
        for (let k = 0; k < N; k++) {
          const odd = 2 * k + 1;
          y += (4 / (Math.PI * odd)) * Math.sin(odd * t);
        }
      } else if (wf === 'sawtooth') {
        const s = (u + 0.5) % 1;
        yTarget = (s * 2 - 1);
        for (let k = 1; k <= N; k++) {
          y += (2 / Math.PI) * (k % 2 === 1 ? 1 : -1) * Math.sin(k * (t - Math.PI)) / k;
        }
      } else if (wf === 'triangle') {
        yTarget = (2 / Math.PI) * Math.asin(Math.sin(t));
        for (let k = 0; k < N; k++) {
          const odd = 2 * k + 1;
          const sign = k % 2 === 0 ? 1 : -1;
          y += (8 / (Math.PI * Math.PI)) * sign * Math.sin(odd * t) / (odd * odd);
        }
      } else {
        const env = Math.exp(-Math.pow((u - 0.5) * 4.5, 2));
        yTarget = env * Math.cos((u - 0.5) * 28);
        for (let k = 1; k <= N; k++) {
          const wgt = Math.exp(-Math.pow((k - 6) * 0.25, 2)) * 0.42;
          y += wgt * Math.cos((u - 0.5) * (k * 4.5));
        }
      }
      fPos[i * 3] = u * 16 - 8;
      fPos[i * 3 + 1] = y * 1.8 * amp;
      fPos[i * 3 + 2] = 0.08;
      tPos[i * 3] = u * 16 - 8;
      tPos[i * 3 + 1] = yTarget * 1.8 * amp;
      tPos[i * 3 + 2] = -0.06;
    }
    a.fourierGeo.attributes.position.needsUpdate = true;
    a.targetGeo.attributes.position.needsUpdate = true;
  }

  // =========================================================================
  // ROOM 2 (H2): Riemannsche Zeta-Landschaft ζ(s)
  // =========================================================================
  _buildRiemannRoom() {
    const id = 'math_house_2';
    const g = this._makeRoomGroup(id);

    const nx = 64;
    const nz = 96;
    const w = 16;
    const depth = 30;
    const geo = new THREE.PlaneGeometry(w, depth, nx - 1, nz - 1);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const tmpCol = new THREE.Color();

    for (let iz = 0; iz < nz; iz++) {
      const t = 6 + (iz / (nz - 1)) * 42;
      for (let ix = 0; ix < nx; ix++) {
        const sigma = 0.05 + (ix / (nx - 1)) * 0.93;
        const idx = iz * nx + ix;
        const [zr, zi] = zetaApprox(sigma, t, 48);
        const mag = Math.hypot(zr, zi);
        const phase = Math.atan2(zi, zr);
        const h = Math.min(7.5, Math.log(1 + mag) * 2.9);
        pos.setY(idx, h);
        tmpCol.setHSL((phase + Math.PI) / (Math.PI * 2), 0.85, Math.min(0.66, 0.24 + mag * 0.14));
        colors[idx * 3] = tmpCol.r;
        colors[idx * 3 + 1] = tmpCol.g;
        colors[idx * 3 + 2] = tmpCol.b;
      }
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrainGroup = new THREE.Group();
    terrainGroup.position.y = -1.5;
    terrainGroup.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.18, side: THREE.DoubleSide })));
    terrainGroup.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xe2e8f0, wireframe: true, transparent: true, opacity: 0.08 })));
    g.add(terrainGroup);

    const critX = ((0.5 - 0.05) / 0.93 - 0.5) * w;
    g.add(makeTubeFromPoints([new THREE.Vector3(critX, -1.4, -depth / 2), new THREE.Vector3(critX, -1.4, depth / 2)], 0.09, new THREE.MeshBasicMaterial({ color: 0xf43f5e }), 16, 8));

    const zeros = [14.135, 21.022, 25.011, 30.425, 32.935, 37.586, 40.919, 43.327];
    const zeroMeshes = [];
    zeros.forEach((tz, i) => {
      const zPos = ((tz - 6) / 42 - 0.5) * depth;
      const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      diamond.position.set(critX, -0.8, zPos);
      g.add(diamond);
      zeroMeshes.push(diamond);
      if (i % 2 === 0) {
        const l = makeLabel(`ζ(½ + ${tz.toFixed(2)}i) = 0`, '#fde047', `Nullstelle #${i + 1}`);
        this._registerLabel(id, l.obj, l.el, [critX, 1.3 + (i % 4 === 0 ? 0.5 : 0), zPos]);
      }
    });

    const probePlane = new THREE.Mesh(
      new THREE.PlaneGeometry(w + 1.5, 9.5),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
    );
    g.add(probePlane);

    const probeOrb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    g.add(probeOrb);

    const lbls = [
      ['Re(s) = ½', '#f43f5e', 'Kritische Gerade', [critX, -2.6, depth / 2 + 1.0]],
      ['Re(s) → 1', '#38bdf8', 'Konvergenz-Rand', [w / 2 + 1.2, 0.2, 0]],
      ['Re(s) → 0', '#a855f7', 'Funktionalgleichung', [-w / 2 - 1.2, 0.2, 0]],
    ];
    for (const [tx, col, sub, p] of lbls) {
      const l = makeLabel(tx, col, sub);
      this._registerLabel(id, l.obj, l.el, p);
    }

    this.roomAnim[id] = { terrainGroup, probePlane, probeOrb, zeroMeshes, w, depth };
    this._updateRiemannVisuals();
  }

  _updateRiemannVisuals() {
    const a = this.roomAnim['math_house_2'];
    if (!a) return;
    const st = this.stateByRoom['math_house_2'];
    const relief = Number(st.relief || 1.0);
    a.terrainGroup.scale.y = relief;
    const px = ((st.sigma - 0.05) / 0.93 - 0.5) * a.w;
    const pz = ((st.t - 6) / 42 - 0.5) * a.depth;
    a.probePlane.position.set(0, 2.2, pz);
    const [zr, zi] = zetaApprox(st.sigma, st.t, 48);
    const mag = Math.hypot(zr, zi);
    const py = Math.min(7.5, Math.log(1 + mag) * 2.9) * relief - 1.5 + 0.35;
    a.probeOrb.position.set(px, py, pz);
    a.probeOrb.material.color.setHex(mag < 0.22 ? 0x22c55e : 0xf43f5e);
  }

  // =========================================================================
  // ROOM 3 (H3): Hyperbolischer Raum ℍ³ (Poincaré-Kugel)
  // =========================================================================
  _buildHyperbolicRoom() {
    const id = 'math_house_3';
    const g = this._makeRoomGroup(id);
    const R = 12.2;

    g.add(new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), new THREE.MeshBasicMaterial({ color: 0x2dd4bf, wireframe: true, transparent: true, opacity: 0.14 })));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(R - 0.08, 40, 28), new THREE.MeshPhysicalMaterial({ color: 0x0f766e, transparent: true, opacity: 0.06, side: THREE.BackSide, depthWrite: false })));

    const addGeodesic = (p1, p2, col, rad = 0.08) => {
      const u = p1.clone().normalize();
      const v = p2.clone().normalize();
      const dot = THREE.MathUtils.clamp(u.dot(v), -0.999, 0.999);
      const half = Math.acos(dot) * 0.5;
      if (Math.abs(Math.sin(half)) < 0.05) {
        g.add(makeTubeFromPoints([u.clone().multiplyScalar(R), v.clone().multiplyScalar(R)], rad, new THREE.MeshBasicMaterial({ color: col }), 20, 6));
        return;
      }
      const mid = u.clone().add(v).normalize();
      const center = mid.multiplyScalar(1 / Math.cos(half));
      const arcR = Math.tan(half);
      const e1 = u.clone().sub(center).normalize();
      const e2 = v.clone().sub(center).normalize();
      const pts = [];
      for (let k = 0; k <= 36; k++) {
        const s = k / 36;
        pts.push(e1.clone().multiplyScalar(1 - s).addScaledVector(e2, s).normalize().multiplyScalar(arcR).add(center).multiplyScalar(R));
      }
      g.add(makeTubeFromPoints(pts, rad, new THREE.MeshBasicMaterial({ color: col }), 36, 6));
    };

    addGeodesic(new THREE.Vector3(-1, -0.35, 0), new THREE.Vector3(1, -0.35, 0), 0xfbbf24, 0.12);
    addGeodesic(new THREE.Vector3(-0.92, 0.32, 0.18), new THREE.Vector3(0.92, 0.32, 0.18), 0x38bdf8, 0.09);
    addGeodesic(new THREE.Vector3(-0.82, 0.56, -0.25), new THREE.Vector3(0.82, 0.56, -0.25), 0xf43f5e, 0.09);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      addGeodesic(
        new THREE.Vector3(Math.cos(a), 0.35 * Math.sin(a * 2), Math.sin(a)),
        new THREE.Vector3(Math.cos(a + 1.6), -0.35 * Math.sin(a * 2), Math.sin(a + 1.6)),
        0x14b8a6, 0.045
      );
    }

    const cellBase = [];
    const rand = mulberry32(1882);
    [{ r: 0.0, n: 1 }, { r: 0.34, n: 14 }, { r: 0.56, n: 32 }, { r: 0.74, n: 64 }, { r: 0.87, n: 96 }].forEach((def) => {
      for (let i = 0; i < def.n; i++) {
        if (def.r === 0) cellBase.push(new THREE.Vector3(0, 0, 0));
        else {
          const th = rand() * Math.PI * 2;
          const ph = Math.acos(2 * rand() - 1);
          cellBase.push(new THREE.Vector3(def.r * Math.sin(ph) * Math.cos(th), def.r * Math.cos(ph), def.r * Math.sin(ph) * Math.sin(th)));
        }
      }
    });
    const cellMesh = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ color: 0x2dd4bf, roughness: 0.28, metalness: 0.4, emissive: 0x0f766e, emissiveIntensity: 0.35 }),
      cellBase.length
    );
    const cTmp = new THREE.Color();
    cellBase.forEach((p, idx) => {
      cTmp.setHSL(0.46 + p.length() * 0.22, 0.82, 0.56);
      cellMesh.setColorAt(idx, cTmp);
    });
    if (cellMesh.instanceColor) cellMesh.instanceColor.needsUpdate = true;
    g.add(cellMesh);

    const lbls = [
      ['S²_∞ Rand', '#2dd4bf', 'Unendlich weit entfernt', [0, R + 0.8, 0]],
      ['Gerade g', '#fbbf24', 'Orthogonaler Kreisbogen', [-8.5, -5.2, 0.5]],
      ['Hyperparallelen', '#f43f5e', '∞ Parallelen durch 1 Punkt', [6.2, 6.2, -1.8]],
      ['ds = 2|dx|/(1−r²)', '#38bdf8', 'Konforme Metrik (K = −1)', [0, -R - 0.6, 0]],
    ];
    for (const [tx, col, sub, p] of lbls) {
      const l = makeLabel(tx, col, sub);
      this._registerLabel(id, l.obj, l.el, p);
    }

    this.roomAnim[id] = { cellMesh, cellBase, R, dummy: new THREE.Object3D() };
    this._updateHyperbolicVisuals();
  }

  _updateHyperbolicVisuals() {
    const a = this.roomAnim['math_house_3'];
    if (!a) return;
    const st = this.stateByRoom['math_house_3'];
    const bVec = new THREE.Vector3(st.boostX, st.boostY, 0);
    if (bVec.length() > 0.92) bVec.setLength(0.92);
    const mult = Number(st.cellScale || 1.0);
    a.cellBase.forEach((orig, idx) => {
      const mv = mobiusAdd(orig, bVec);
      const scale = Math.max(0.12, 1.38 * (1 - mv.lengthSq())) * mult;
      a.dummy.position.copy(mv).multiplyScalar(a.R);
      a.dummy.scale.setScalar(scale);
      a.dummy.rotation.set(idx * 0.3 + st.boostX, idx * 0.5 + st.boostY, 0);
      a.dummy.updateMatrix();
      a.cellMesh.setMatrixAt(idx, a.dummy.matrix);
    });
    a.cellMesh.instanceMatrix.needsUpdate = true;
  }

  // =========================================================================
  // ROOM 4 (H4): p-adischer Ultrametrischer Raum (Bruhat-Tits-Baum)
  // =========================================================================
  _buildPadicRoom(pVal) {
    const id = 'math_house_4';
    const p = primeFromVal(pVal);
    if (!this.roomGroups.has(id)) this._makeRoomGroup(id);
    const g = this.roomGroups.get(id);
    while (g.children.length > 0) g.remove(g.children[0]);
    (this.roomLabels.get(id) || []).forEach((item) => item.el.remove());
    this.roomLabels.set(id, []);

    const spread = Number(this.stateByRoom[id]?.spread || 1.0);
    const maxDepth = p === 2 ? 4 : 3;
    const branchPts = [];
    const nodePositions = [];
    const rootPos = new THREE.Vector3(0, 7.5, 0);

    const buildTree = (parent, angleCenter, arcSpan, depth) => {
      if (depth > maxDepth) return;
      const yStep = 3.5;
      const radius = (depth === 0 ? 4.8 : (p === 2 ? 6.8 : 8.8) / Math.pow(p * 0.58, depth - 0.65)) * spread;
      for (let k = 0; k < p; k++) {
        const ang = angleCenter + ((k / p) - (p - 1) / (2 * p)) * arcSpan;
        const child = new THREE.Vector3(parent.x + Math.cos(ang) * radius, parent.y - yStep, parent.z + Math.sin(ang) * radius);
        branchPts.push(parent.x, parent.y, parent.z, child.x, child.y, child.z);
        nodePositions.push({ pos: child, depth: depth + 1 });
        buildTree(child, ang, arcSpan / Math.max(2.0, p * 0.85), depth + 1);
      }
    };
    buildTree(rootPos, 0, Math.PI * 2, 0);

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(branchPts, 3));
    g.add(new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.72 })));

    const nodeMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.32, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xb45309, emissiveIntensity: 0.4, roughness: 0.3 }),
      nodePositions.length + 1
    );
    const dummy = new THREE.Object3D();
    dummy.position.copy(rootPos);
    dummy.scale.setScalar(1.8);
    dummy.updateMatrix();
    nodeMesh.setMatrixAt(0, dummy.matrix);
    const nCol = new THREE.Color();
    nodeMesh.setColorAt(0, nCol.setHex(0xffffff));
    nodePositions.forEach((n, i) => {
      dummy.position.copy(n.pos);
      dummy.scale.setScalar(Math.max(0.45, 1.35 - n.depth * 0.2));
      dummy.updateMatrix();
      nodeMesh.setMatrixAt(i + 1, dummy.matrix);
      nCol.setHSL(0.11 + (n.depth / (maxDepth + 1)) * 0.42, 0.85, 0.58);
      nodeMesh.setColorAt(i + 1, nCol);
    });
    nodeMesh.instanceMatrix.needsUpdate = true;
    if (nodeMesh.instanceColor) nodeMesh.instanceColor.needsUpdate = true;
    g.add(nodeMesh);

    [10.5, 6.5, 3.3].forEach((rad, i) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(rad, 0.06, 8, 64).rotateX(Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: i === 0 ? 0xf59e0b : i === 1 ? 0x38bdf8 : 0x34d399, transparent: true, opacity: 0.65 })
      );
      ring.position.set(0, -6.4 + i * 2.2, 0);
      g.add(ring);
    });

    const distRing = new THREE.Mesh(
      new THREE.TorusGeometry(5.5, 0.14, 12, 64).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xf472b6 })
    );
    distRing.position.set(0, -2.5, 0);
    g.add(distRing);

    const triA = new THREE.Vector3(-4.2, -5.5, 6.8);
    const triB = new THREE.Vector3(4.2, -5.5, 6.8);
    const triC = new THREE.Vector3(0, 1.2, 8.2);
    const triMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    [[triA, triB], [triB, triC], [triC, triA]].forEach(([u, v]) => {
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(u, v), 8, 0.085, 8, false), triMat));
    });

    const p2 = p * p;
    const p3 = p * p * p;
    const lbls = [
      [`ℚ_${p} Bruhat-Tits-Baum`, '#fbbf24', `${p}-fach verzweigt`, [0, 9.2, 0]],
      [`|${p3}|_${p} = 1/${p3}`, '#34d399', 'Näher an 0 als 1!', [0, -1.3, 0]],
      [`|${p2}|_${p} = 1/${p2}`, '#38bdf8', 'Kugel |x| ≤ p⁻²', [6.8, -3.9, 0]],
      [`|1|_${p} = 1`, '#f59e0b', 'Äußere Einheitssphäre', [10.8, -6.0, 0]],
      ['Ultrametrisches Dreieck', '#f43f5e', 'Immer gleichschenklig!', [0, 2.2, 8.4]],
    ];
    for (const [tx, col, sub, pos] of lbls) {
      const l = makeLabel(tx, col, sub);
      this._registerLabel(id, l.obj, l.el, pos);
    }

    this.roomAnim[id] = { currentP: p, currentSpread: spread, distRing };
    this._updatePadicDistRing();
    this._syncVisibility();
  }

  _updatePadicDistRing() {
    const a = this.roomAnim['math_house_4'];
    if (!a) return;
    const st = this.stateByRoom['math_house_4'];
    const info = padicNorm(st.numA - st.numB, primeFromVal(st.prime));
    const scale = info.norm === 0 ? 0.08 : Math.max(0.18, info.norm * 1.9);
    a.distRing.scale.setScalar(scale);
  }

  // =========================================================================
  // ROOM 5 (H5): 4D-Hopf-Faserung & Clifford-Torus (S³ → S²)
  // =========================================================================
  _buildHopfRoom() {
    const id = 'math_house_5';
    const g = this._makeRoomGroup(id);

    const fiberSpecs = [];
    const latAngles = [
      { shell: 0, eta: 0.56, count: 14, color: 0x38bdf8 },
      { shell: 1, eta: 0.92, count: 18, color: 0xfb7185 },
      { shell: 2, eta: 1.24, count: 16, color: 0xfbbf24 },
    ];
    const segs = 64;
    for (const ring of latAngles) {
      for (let i = 0; i < ring.count; i++) {
        const phi = (i / ring.count) * Math.PI * 2;
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((segs + 1) * 3), 3));
        const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: ring.color, transparent: true, opacity: 0.88 }));
        g.add(line);
        fiberSpecs.push({ shell: ring.shell, eta: ring.eta, phi, geo, line });
      }
    }

    g.add(makeTubeFromPoints([new THREE.Vector3(0, -11.5, 0), new THREE.Vector3(0, 11.5, 0)], 0.09, new THREE.MeshBasicMaterial({ color: 0xffffff }), 12, 8));
    const torus = new THREE.Mesh(
      new THREE.TorusGeometry(4.8, 2.2, 24, 48).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x6366f1, wireframe: true, transparent: true, opacity: 0.08 })
    );
    g.add(torus);

    const lbls = [
      ['S³ → S²', '#fb7185', '48 verkettete Kreis-Fasern', [8.8, 4.2, 0]],
      ['Clifford-Torus', '#38bdf8', 'π(x,y,z,w) = (x,y,z)/(1−w)', [-8.5, 2.2, 2.0]],
      ['∞-Faser (Pol)', '#ffffff', 'Unendliche Mittelachse', [0, 12.1, 0]],
      ['Villarceau-Kreise', '#fbbf24', 'Paarweise unberührt', [0, -6.5, 6.2]],
    ];
    for (const [tx, col, sub, p] of lbls) {
      const l = makeLabel(tx, col, sub);
      this._registerLabel(id, l.obj, l.el, p);
    }

    this.roomAnim[id] = { fiberSpecs, segs, torus };
    this._updateHopfVisuals();
  }

  _updateHopfVisuals() {
    const a = this.roomAnim['math_house_5'];
    if (!a) return;
    const st = this.stateByRoom['math_house_5'];
    const rz = THREE.MathUtils.degToRad(st.zwAngle || 0);
    const rx = THREE.MathUtils.degToRad(st.xwAngle || 0);
    const cz = Math.cos(rz);
    const sz = Math.sin(rz);
    const cx = Math.cos(rx);
    const sx = Math.sin(rx);
    const shells = Math.round(Number(st.shells || 3));
    const poleOffset = Number(st.poleZoom || 1.38);

    for (const spec of a.fiberSpecs) {
      spec.line.visible = spec.shell < shells;
      if (!spec.line.visible) continue;
      const arr = spec.geo.attributes.position.array;
      const sinEta = Math.sin(spec.eta);
      const cosEta = Math.cos(spec.eta);
      for (let k = 0; k <= a.segs; k++) {
        const xi = (k / a.segs) * Math.PI * 2;
        const t1 = xi;
        const t2 = xi + spec.phi;
        let x4 = Math.cos(t1) * cosEta;
        const y4 = Math.sin(t1) * cosEta;
        let z4 = Math.cos(t2) * sinEta;
        let w4 = Math.sin(t2) * sinEta;
        const zr = z4 * cz - w4 * sz;
        w4 = z4 * sz + w4 * cz;
        z4 = zr;
        const xr = x4 * cx - w4 * sx;
        w4 = x4 * sx + w4 * cx;
        x4 = xr;
        const denom = Math.max(0.22, poleOffset - w4);
        const s = 4.6 / denom;
        arr[k * 3] = x4 * s;
        arr[k * 3 + 1] = z4 * s;
        arr[k * 3 + 2] = y4 * s;
      }
      spec.geo.attributes.position.needsUpdate = true;
    }
  }

  // =========================================================================
  // ROOM 6 (H6): Cantors Transfinite Unendlichkeiten & Menger-Schwamm
  // =========================================================================
  _buildCantorMengerRoom(depthVal) {
    const id = 'math_house_6';
    if (!this.roomGroups.has(id)) this._makeRoomGroup(id);
    const g = this.roomGroups.get(id);
    while (g.children.length > 0) g.remove(g.children[0]);
    (this.roomLabels.get(id) || []).forEach((item) => item.el.remove());
    this.roomLabels.set(id, []);

    const matGroup = new THREE.Group();
    matGroup.position.set(-7.4, 0.5, 0);
    const tileGeo = new THREE.BoxGeometry(0.68, 0.68, 0.14);
    const rand = mulberry32(1891);
    const rows = 9;
    const tileNormalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.35 });
    const tileDiagMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.75, roughness: 0.25 });

    const diagPts = [];
    const diagDigits = [];
    for (let r = 0; r < rows; r++) {
      let rowStr = `r${r + 1}: 0.`;
      for (let c = 0; c < rows; c++) {
        const digit = Math.floor(rand() * 10);
        if (c < 6) rowStr += digit;
        const isDiag = r === c;
        if (isDiag) diagDigits.push(digit);
        const tile = new THREE.Mesh(tileGeo, isDiag ? tileDiagMat : tileNormalMat);
        tile.position.set((c - 4) * 0.85, (4 - r) * 0.85, 0);
        matGroup.add(tile);
        if (isDiag) diagPts.push(tile.position.clone().add(new THREE.Vector3(0, 0, 0.22)));
      }
      if (r % 2 === 0) {
        const rl = makeLabel(`${rowStr}…`, '#94a3b8', '');
        this._registerLabel(id, rl.obj, rl.el, [-12.7, 0.5 + (4 - r) * 0.85, 0]);
      }
    }
    matGroup.add(makeTubeFromPoints(diagPts, 0.08, new THREE.MeshBasicMaterial({ color: 0xf472b6 }), 20, 6));
    g.add(matGroup);

    const depth = Math.max(1, Math.min(3, Math.round(depthVal)));
    const cubes = [];
    const buildMenger = (cx, cy, cz, size, lvl) => {
      if (lvl === 0) { cubes.push([cx, cy, cz, size]); return; }
      const sub = size / 3;
      for (let ix = -1; ix <= 1; ix++) {
        for (let iy = -1; iy <= 1; iy++) {
          for (let iz = -1; iz <= 1; iz++) {
            if ((ix === 0 ? 1 : 0) + (iy === 0 ? 1 : 0) + (iz === 0 ? 1 : 0) >= 2) continue;
            buildMenger(cx + ix * sub, cy + iy * sub, cz + iz * sub, sub, lvl - 1);
          }
        }
      }
    };
    const spongeSize = 8.4;
    buildMenger(0, 0, 0, spongeSize, depth);

    const sponge = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.34, metalness: 0.32 }),
      cubes.length
    );
    const sCol = new THREE.Color();
    cubes.forEach(([x, y, z], idx) => {
      sCol.setHSL(0.42 + (y / spongeSize + 0.5) * 0.14, 0.78, 0.48 + (z / spongeSize + 0.5) * 0.12);
      sponge.setColorAt(idx, sCol);
    });
    if (sponge.instanceColor) sponge.instanceColor.needsUpdate = true;
    sponge.position.set(6.4, 0.5, 0);
    g.add(sponge);

    const lbls = [
      ['Cantors Diagonal-Matrix', '#f472b6', 'r* ≠ rₙ ⇒ |ℝ| = 𝔠 > ℵ₀', [-7.4, 5.5, 0.4]],
      [`Menger-Schwamm (Stufe ${depth})`, '#34d399', `${cubes.length.toLocaleString('de-DE')} Würfel · V=(20/27)^${depth}`, [6.4, 5.8, 0]],
      ['Dimension ≈ 2,727', '#38bdf8', 'Oberfläche → ∞, Volumen → 0', [6.4, -4.9, 0]],
    ];
    for (const [tx, col, sub, pos] of lbls) {
      const l = makeLabel(tx, col, sub);
      this._registerLabel(id, l.obj, l.el, pos);
    }

    this.roomAnim[id] = { sponge, cubes, diagDigits, depth, dummy: new THREE.Object3D() };
    this._updateMengerExplode();
    this._syncVisibility();
  }

  _updateMengerExplode() {
    const a = this.roomAnim['math_house_6'];
    if (!a) return;
    const explode = Number(this.stateByRoom['math_house_6']?.explode || 0);
    const factor = 1 + explode * 0.9;
    a.cubes.forEach(([x, y, z, sz], idx) => {
      a.dummy.position.set(x * factor, y * factor, z * factor);
      a.dummy.scale.setScalar(sz * 0.98);
      a.dummy.rotation.set(0, 0, 0);
      a.dummy.updateMatrix();
      a.sponge.setMatrixAt(idx, a.dummy.matrix);
    });
    a.sponge.instanceMatrix.needsUpdate = true;
  }

  // =========================================================================
  // ROOM 7 (M7): Mandelbrot Deep-Zoom Canyon + 3D Raymarched Mandelbulb!
  // =========================================================================
  _buildMandelbrotRoom() {
    const id = 'math_mandelbrot';
    const g = this._makeRoomGroup(id);

    this.mandelbulbUniforms = {
      uCenter: { value: new THREE.Vector3(0, 2.6, 0) },
      uPower: { value: 8.0 },
      uColorPhase: { value: 0.4 },
      uTime: { value: 0.0 },
    };
    const bulbMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: true,
      toneMapped: false,
      uniforms: this.mandelbulbUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uCenter;
        uniform float uPower;
        uniform float uColorPhase;
        uniform float uTime;
        varying vec3 vWorldPos;

        vec3 palette(float t) {
          vec3 a = vec3(0.45, 0.42, 0.62);
          vec3 b = vec3(0.48, 0.44, 0.38);
          vec3 c = vec3(1.0, 1.0, 1.0);
          vec3 d = vec3(0.05 + uColorPhase, 0.32 + uColorPhase * 0.7, 0.62 + uColorPhase * 0.4);
          return a + b * cos(6.28318 * (c * t + d));
        }

        vec2 mandelbulbDE(vec3 pos) {
          vec3 p = (pos - uCenter) / 3.4;
          vec3 z = p;
          float dr = 1.0;
          float r = 0.0;
          float trap = 1e6;
          for (int i = 0; i < 7; i++) {
            r = length(z);
            if (r > 2.2) break;
            trap = min(trap, r);
            float theta = acos(clamp(z.z / max(r, 0.0001), -1.0, 1.0));
            float phi = atan(z.y, z.x);
            dr = pow(max(r, 0.0001), uPower - 1.0) * uPower * dr + 1.0;
            float zr = pow(max(r, 0.0001), uPower);
            theta *= uPower;
            phi *= uPower;
            z = zr * vec3(sin(theta) * cos(phi), sin(phi) * sin(theta), cos(theta)) + p;
          }
          return vec2(0.5 * log(max(r, 0.0001)) * r / max(dr, 0.0001) * 3.4, trap);
        }

        void main() {
          vec3 ro = cameraPosition;
          vec3 rd = normalize(vWorldPos - cameraPosition);
          vec3 oc = ro - uCenter;
          float b = dot(oc, rd);
          float c = dot(oc, oc) - 5.9 * 5.9;
          float h = b * b - c;
          if (h < 0.0) discard;
          float sq = sqrt(h);
          float tNear = max(0.0, -b - sq);
          float tFar = -b + sq;
          float t = tNear;
          float hitTrap = 0.0;
          bool hit = false;
          for (int i = 0; i < 42; i++) {
            vec2 res = mandelbulbDE(ro + rd * t);
            if (res.x < 0.012) { hit = true; hitTrap = res.y; break; }
            t += res.x * 0.92;
            if (t > tFar) break;
          }
          if (!hit) discard;
          vec3 hp = ro + rd * t;
          vec2 e = vec2(0.015, 0.0);
          vec3 n = normalize(vec3(
            mandelbulbDE(hp + e.xyy).x - mandelbulbDE(hp - e.xyy).x,
            mandelbulbDE(hp + e.yxy).x - mandelbulbDE(hp - e.yxy).x,
            mandelbulbDE(hp + e.yyx).x - mandelbulbDE(hp - e.yyx).x
          ));
          vec3 ld = normalize(vec3(0.65, 0.78, 0.55));
          float diff = max(dot(n, ld), 0.14);
          float rim = pow(1.0 - max(dot(n, -rd), 0.0), 2.8);
          vec3 col = palette(hitTrap * 1.45 + 0.12 * uTime);
          col = col * (0.35 + diff * 0.95) + vec3(0.35, 0.75, 1.0) * rim * 0.65;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const bulbSphere = new THREE.Mesh(new THREE.SphereGeometry(6.0, 32, 24), bulbMat);
    bulbSphere.position.set(0, 2.6, 0);
    g.add(bulbSphere);

    this.mandelPlaneUniforms = {
      uCenter: { value: new THREE.Vector2(-0.5, 0.0) },
      uZoom: { value: 0.4 },
      uIters: { value: 88 },
      uColorPhase: { value: 0.4 },
      uJulia: { value: 0.0 },
    };
    const planeMat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      toneMapped: false,
      uniforms: this.mandelPlaneUniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec2 uCenter;
        uniform float uZoom;
        uniform int uIters;
        uniform float uColorPhase;
        uniform float uJulia;
        varying vec2 vUv;

        vec3 palette(float t) {
          vec3 a = vec3(0.45, 0.40, 0.60);
          vec3 b = vec3(0.50, 0.45, 0.40);
          vec3 c = vec3(1.0, 1.0, 1.0);
          vec3 d = vec3(uColorPhase, uColorPhase + 0.33, uColorPhase + 0.67);
          return a + b * cos(6.28318 * (c * t + d));
        }

        void main() {
          float scale = 3.2 / pow(2.0, uZoom);
          vec2 p = (vUv - 0.5) * scale;
          vec2 z = uJulia > 0.5 ? p * 1.15 : vec2(0.0);
          vec2 c = uJulia > 0.5 ? uCenter : (p + uCenter);
          float iter = 0.0;
          bool escaped = false;
          for (int i = 0; i < 160; i++) {
            if (i >= uIters) break;
            float x = z.x * z.x - z.y * z.y + c.x;
            float y = 2.0 * z.x * z.y + c.y;
            z = vec2(x, y);
            if (dot(z, z) > 16.0) { escaped = true; iter = float(i); break; }
          }
          if (!escaped) {
            gl_FragColor = vec4(0.02, 0.03, 0.08, 1.0);
          } else {
            float mu = iter + 1.0 - log(log(max(length(z), 1.001))) / log(2.0);
            vec3 col = palette(mu * 0.045);
            gl_FragColor = vec4(col, 1.0);
          }
        }
      `,
    });
    const canyonPlane = new THREE.Mesh(new THREE.PlaneGeometry(24, 24).rotateX(-Math.PI / 2), planeMat);
    canyonPlane.position.set(0, -4.8, 0);
    g.add(canyonPlane);

    const orbitGeo = new THREE.BufferGeometry();
    orbitGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(22 * 3), 3));
    const orbitLine = new THREE.Line(orbitGeo, new THREE.LineBasicMaterial({ color: 0xfef08a }));
    g.add(orbitLine);

    const lbls = [
      ['3D Mandelbulb (GLSL)', '#f472b6', 'rᵖ Raymarching · Flieg hinein!', [0, 8.2, 0]],
      ['Mandelbrot / Julia Deep-Zoom', '#38bdf8', 'zₙ₊₁ = zₙ² + c', [0, -4.1, 10.6]],
      ['Orbit z₀ → z₁ → z₂ …', '#fef08a', 'Gefangen vs. Flucht nach ∞', [6.5, -1.5, 4.0]],
    ];
    for (const [tx, col, sub, pos] of lbls) {
      const l = makeLabel(tx, col, sub);
      this._registerLabel(id, l.obj, l.el, pos);
    }

    this.roomAnim[id] = { orbitGeo };
    this._updateMandelbrotVisuals();
  }

  _updateMandelbrotVisuals() {
    const st = this.stateByRoom['math_mandelbrot'];
    if (!st || !this.mandelbulbUniforms) return;
    this.mandelbulbUniforms.uPower.value = Number(st.power || 8);
    this.mandelbulbUniforms.uColorPhase.value = Number(st.colorPhase || 0.4);
    this.mandelPlaneUniforms.uCenter.value.set(Number(st.cx || -0.5), Number(st.cy || 0));
    this.mandelPlaneUniforms.uZoom.value = Number(st.zoom || 0.4);
    this.mandelPlaneUniforms.uIters.value = Math.round(Number(st.iters || 88));
    this.mandelPlaneUniforms.uColorPhase.value = Number(st.colorPhase || 0.4);
    this.mandelPlaneUniforms.uJulia.value = Number(st.julia || 0) > 0.5 ? 1.0 : 0.0;

    const a = this.roomAnim['math_mandelbrot'];
    if (a?.orbitGeo) {
      const arr = a.orbitGeo.attributes.position.array;
      let zx = 0;
      let zy = 0;
      const cx = Number(st.cx || -0.5);
      const cy = Number(st.cy || 0);
      for (let i = 0; i < 22; i++) {
        arr[i * 3] = THREE.MathUtils.clamp(zx * 3.8, -10, 10);
        arr[i * 3 + 1] = -4.2 + i * 0.14;
        arr[i * 3 + 2] = THREE.MathUtils.clamp(zy * 3.8, -10, 10);
        const nx = zx * zx - zy * zy + cx;
        const ny = 2 * zx * zy + cy;
        zx = nx;
        zy = ny;
        if (zx * zx + zy * zy > 16) { zx = 2.6; zy = 0; }
      }
      a.orbitGeo.attributes.position.needsUpdate = true;
    }
  }

  // =========================================================================
  // Live Mathematical Telemetry per Room
  // =========================================================================
  getTelemetry(roomId = this.activeRoomId, lang = 'de') {
    const de = lang !== 'en';
    const st = this.stateByRoom[roomId] || {};
    if (roomId === 'math_house_1') {
      const N = Math.round(st.dims || 7);
      const energyPct = Math.min(99.9, (1 - 1 / (N * 2 + 1)) * 100).toFixed(1);
      return [
        { label: de ? 'Aktive Achsen' : 'Active Axes', value: `${N} / 16` },
        { label: 'Parseval ∑|cₙ|²', value: `${energyPct}%` },
        { label: de ? 'Wellenform' : 'Wave', value: String(st.waveform || 'square').toUpperCase() },
      ];
    }
    if (roomId === 'math_house_2') {
      const [zr, zi] = zetaApprox(st.sigma, st.t, 48);
      const mag = Math.hypot(zr, zi);
      const hit = mag < 0.22;
      return [
        { label: 's = σ + it', value: `${Number(st.sigma).toFixed(2)} + ${Number(st.t).toFixed(2)}i` },
        { label: '|ζ(s)|', value: hit ? `${mag.toFixed(3)} ★ NULL` : mag.toFixed(3) },
      ];
    }
    if (roomId === 'math_house_3') {
      const r = Math.min(0.98, Math.hypot(st.boostX || 0, st.boostY || 0));
      const dH = (2 * Math.atanh(r)).toFixed(2);
      return [
        { label: de ? 'Euklid. r' : 'Euclid r', value: r.toFixed(2) },
        { label: de ? 'Hyperb. Distanz d_H' : 'Hyperb. Dist d_H', value: `${dH} (K=−1)` },
      ];
    }
    if (roomId === 'math_house_4') {
      const p = primeFromVal(st.prime);
      const info = padicNorm(st.numA - st.numB, p);
      return [
        { label: `|${st.numA} − ${st.numB}|_${p}`, value: `${info.label} (${info.norm.toFixed(4)})` },
        { label: '|A − B| (ℝ)', value: String(Math.abs(st.numA - st.numB)) },
      ];
    }
    if (roomId === 'math_house_5') {
      const counts = [14, 32, 48];
      const sh = Math.max(1, Math.min(3, Math.round(st.shells || 3)));
      return [
        { label: de ? '4D-Winkel (zw, xw)' : '4D (zw, xw)', value: `${Math.round(st.zwAngle)}°, ${Math.round(st.xwAngle)}°` },
        { label: de ? 'Verkettete Fasern' : 'Linked Fibers', value: `${counts[sh - 1]} Ringe` },
      ];
    }
    if (roomId === 'math_house_6') {
      const d = Math.round(st.depth || 3);
      const cubes = Math.pow(20, d);
      const vol = (Math.pow(20 / 27, d) * 100).toFixed(1);
      const a = this.roomAnim['math_house_6'];
      const shift = Math.round(st.diagShift || 1);
      const rStar = a?.diagDigits ? `0.${a.diagDigits.map((x) => (x + shift) % 10).join('')}…` : '0.…';
      return [
        { label: de ? 'Würfel / Volumen' : 'Cubes / Vol', value: `${cubes.toLocaleString('de-DE')} (${vol}%)` },
        { label: 'Cantor r* ∉ Liste', value: rStar },
      ];
    }
    if (roomId === 'math_mandelbrot') {
      const mag = Math.round(Math.pow(2, st.zoom || 0));
      let zx = 0; let zy = 0; let escaped = false;
      for (let i = 0; i < 64; i++) {
        const nx = zx * zx - zy * zy + (st.cx || -0.5);
        const ny = 2 * zx * zy + (st.cy || 0);
        zx = nx; zy = ny;
        if (zx * zx + zy * zy > 16) { escaped = true; break; }
      }
      return [
        { label: de ? 'Vergrößerung' : 'Zoom', value: `${mag.toLocaleString('de-DE')}×` },
        { label: 'c = (Re, Im)', value: `${Number(st.cx).toFixed(4)}, ${Number(st.cy).toFixed(4)}` },
        { label: 'Orbit', value: escaped ? (de ? 'Flucht → ∞' : 'Escaped') : (de ? 'Gefangen (IN)' : 'Bounded (IN)') },
      ];
    }
    return [];
  }

  // =========================================================================
  // Public Control API
  // =========================================================================
  _syncVisibility() {
    for (const [id, g] of this.roomGroups.entries()) {
      const show = this.visible && id === this.activeRoomId;
      g.visible = show;
      for (const l of this.roomLabels.get(id) || []) {
        l.obj.visible = show && this.labelsVisible;
        l.el.style.display = show && this.labelsVisible ? '' : 'none';
      }
    }
    this.root.visible = this.visible;
    if (!this.visible) this.vrBoard.visible = false;
  }

  setVisible(flag) {
    this.visible = Boolean(flag);
    this._syncVisibility();
  }

  setActiveRoom(roomId) {
    if (!this.roomGroups.has(roomId)) return;
    this.activeRoomId = roomId;
    this.lastVrKey = '';
    this._syncVisibility();
  }

  setLabelsVisible(flag) {
    this.labelsVisible = Boolean(flag);
    this._syncVisibility();
  }

  setAutoFly(flag) {
    this.autoFly = Boolean(flag);
  }

  setControl(key, rawValue, roomId = this.activeRoomId) {
    const meta = this.getRoomMeta(roomId);
    const st = this.stateByRoom[roomId];
    if (!st) return;
    const ctrl = meta.controls.find((c) => c.key === key);
    if (ctrl && ctrl.type === 'range') {
      st[key] = Math.max(ctrl.min, Math.min(ctrl.max, Number(rawValue)));
    } else if (key === 'prime' || key === 'depth' || key === 'shells' || key === 'julia') {
      st[key] = Number(rawValue);
    } else {
      st[key] = rawValue;
    }
    this.lastVrKey = '';

    if (roomId === 'math_house_1') this._updateHilbertVisuals();
    else if (roomId === 'math_house_2') this._updateRiemannVisuals();
    else if (roomId === 'math_house_3') this._updateHyperbolicVisuals();
    else if (roomId === 'math_house_4') {
      if (key === 'prime' || key === 'spread') this._buildPadicRoom(st.prime);
      else this._updatePadicDistRing();
    } else if (roomId === 'math_house_5') this._updateHopfVisuals();
    else if (roomId === 'math_house_6') {
      if (key === 'depth') this._buildCantorMengerRoom(st.depth);
      else if (key === 'explode') this._updateMengerExplode();
    } else if (roomId === 'math_mandelbrot') {
      this._updateMandelbrotVisuals();
    }
  }

  applyPreset(presetId, roomId = this.activeRoomId) {
    const meta = this.getRoomMeta(roomId);
    const p = (meta.presets || []).find((x) => x.id === presetId);
    if (!p) return;
    Object.assign(this.stateByRoom[roomId], p.values);
    this.lastVrKey = '';
    if (roomId === 'math_house_1') this._updateHilbertVisuals();
    else if (roomId === 'math_house_2') this._updateRiemannVisuals();
    else if (roomId === 'math_house_3') this._updateHyperbolicVisuals();
    else if (roomId === 'math_house_4') this._buildPadicRoom(this.stateByRoom[roomId].prime);
    else if (roomId === 'math_house_5') this._updateHopfVisuals();
    else if (roomId === 'math_house_6') this._buildCantorMengerRoom(this.stateByRoom[roomId].depth);
    else if (roomId === 'math_mandelbrot') this._updateMandelbrotVisuals();
  }

  tick(dt, camera, orbit, isVr, lang = 'de') {
    if (!this.visible) return;
    this.timeSec += dt;

    if (this.activeRoomId === 'math_house_1') {
      const a = this.roomAnim['math_house_1'];
      const spin = Number(this.stateByRoom['math_house_1']?.spin ?? 0.7);
      const t = this.timeSec * Math.max(0.05, spin);
      const dir = new THREE.Vector3(Math.cos(t * 0.45) * 0.72, Math.sin(t * 0.31) * 0.58 + 0.25, Math.sin(t * 0.45) * 0.72).normalize();
      a.psiArrow.setDirection(dir);
      a.cubeGroup.rotation.y = this.timeSec * 0.08;
      a.projBeams.forEach((b) => b.bead.position.copy(b.dir).multiplyScalar(dir.dot(b.dir) * 5.6));
    } else if (this.activeRoomId === 'math_house_2') {
      this.roomAnim['math_house_2'].zeroMeshes.forEach((m, i) => {
        m.rotation.y = this.timeSec * 1.4 + i;
        m.position.y = -0.8 + Math.sin(this.timeSec * 2.2 + i) * 0.18;
      });
    } else if (this.activeRoomId === 'math_house_5') {
      const a = this.roomAnim['math_house_5'];
      a.torus.rotation.y = this.timeSec * 0.08;
      if (this.autoFly) {
        this.stateByRoom['math_house_5'].zwAngle = (this.stateByRoom['math_house_5'].zwAngle + dt * 18) % 360;
        this._updateHopfVisuals();
      }
    } else if (this.activeRoomId === 'math_house_6') {
      const a = this.roomAnim['math_house_6'];
      a.sponge.rotation.y = this.timeSec * 0.12;
      a.sponge.rotation.x = Math.sin(this.timeSec * 0.08) * 0.14;
    } else if (this.activeRoomId === 'math_mandelbrot') {
      this.mandelbulbUniforms.uTime.value = this.timeSec;
      if (this.autoFly) {
        const st = this.stateByRoom['math_mandelbrot'];
        st.zoom = 0.5 + 4.5 * (0.5 + 0.5 * Math.sin(this.timeSec * 0.28));
        st.colorPhase = (st.colorPhase + dt * 0.35) % 6.28;
        this._updateMandelbrotVisuals();
      }
    }

    if (this.autoFly && !isVr && orbit && camera) {
      const meta = this.getRoomMeta();
      const baseR = Math.hypot(meta.camPos[0], meta.camPos[2]);
      const ang = this.timeSec * 0.22;
      camera.position.set(Math.cos(ang) * baseR, meta.camPos[1] + Math.sin(this.timeSec * 0.35) * 2.4, Math.sin(ang) * baseR);
      orbit.target.set(...meta.target);
    }

    this.vrBoard.visible = Boolean(isVr);
    if (isVr && camera) this._updateVrBoard(camera, lang);
  }
}
