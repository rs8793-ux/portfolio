// Perigee: every object, name, catalogue number and orbit below is invented.
// Orbital elements are plausible for their orbit class so the live maths reads
// sensibly, but none of them describes a real spacecraft.
//
// el: a = semi-major axis (km), e = eccentricity, i = inclination (deg),
//     raan = right ascension of ascending node (deg), argp = argument of perigee (deg),
//     M0 = mean anomaly at EPOCH (deg). EPOCH lives in orbit.js.

export const STATION = {
  name: 'Low Tern',
  lat: 37.42,
  lon: -3.61,
  note: 'fictional ground station',
};

export const OBJECTS = [
  // ── Satellites: each carries synthetic Earth imagery on its wings ──
  { id: 'tern-4', name: 'Tern 4', kind: 'sat', model: 'wing', palette: 'true',
    role: 'Earth imaging, visible light', cat: 'FX 31-014A', size: 1.0,
    el: { a: 6918.1, e: 0.0011, i: 97.52, raan: 41.3, argp: 88.1, M0: 12.0 } },
  { id: 'lacewing', name: 'Lacewing', kind: 'sat', model: 'wing', palette: 'nir',
    role: 'Vegetation mapping, near infrared', cat: 'FX 31-022B', size: 1.1,
    el: { a: 7078.4, e: 0.0008, i: 98.21, raan: 132.9, argp: 71.4, M0: 210.5 } },
  { id: 'kiln-2', name: 'Kiln 2', kind: 'sat', model: 'panel', palette: 'thermal',
    role: 'Thermal infrared, wildfire watch', cat: 'FX 30-108A', size: 0.95,
    el: { a: 6978.0, e: 0.0019, i: 51.64, raan: 277.0, argp: 15.2, M0: 98.7 } },
  { id: 'marrow-reef', name: 'Marrow Reef', kind: 'sat', model: 'wing', palette: 'ocean',
    role: 'Ocean colour and plankton blooms', cat: 'FX 32-003A', size: 1.05,
    el: { a: 7178.2, e: 0.0024, i: 66.0, raan: 18.6, argp: 140.0, M0: 330.1 } },
  { id: 'night-ledger', name: 'Night Ledger', kind: 'sat', model: 'panel', palette: 'night',
    role: 'Night lights, low-light imaging', cat: 'FX 30-071C', size: 0.9,
    el: { a: 6928.6, e: 0.0006, i: 53.05, raan: 199.4, argp: 260.3, M0: 45.0 } },
  { id: 'saltpan', name: 'Saltpan', kind: 'sat', model: 'wing', palette: 'swir',
    role: 'Shortwave infrared, minerals', cat: 'FX 31-090A', size: 1.0,
    el: { a: 7021.9, e: 0.0013, i: 97.9, raan: 300.2, argp: 33.0, M0: 160.4 } },
  { id: 'glasswing', name: 'Glasswing', kind: 'sat', model: 'wing', palette: 'true',
    role: 'High-latitude relay on a long ellipse', cat: 'FX 29-040A', size: 1.15,
    el: { a: 26560.0, e: 0.72, i: 63.4, raan: 81.0, argp: 270.0, M0: 190.0 } },
  { id: 'hollow-bell', name: 'Hollow Bell', kind: 'sat', model: 'dish', palette: 'storm',
    role: 'Weather, full-disc storm watch', cat: 'FX 28-012A', size: 1.25,
    el: { a: 42164.2, e: 0.0002, i: 0.05, raan: 0.0, argp: 0.0, M0: 75.0 } },

  // ── Rocket bodies ──
  { id: 'r2-stage', name: 'Spent upper stage R2', kind: 'body', model: 'stage',
    role: 'Rocket body, left in transfer orbit', cat: 'FX 31-014C', size: 1.2,
    el: { a: 24420.0, e: 0.731, i: 27.0, raan: 214.5, argp: 178.0, M0: 20.0 } },
  { id: 'interstage', name: 'Interstage ring', kind: 'body', model: 'interstage',
    role: 'Rocket part, separated at staging', cat: 'FX 31-022D', size: 1.0,
    el: { a: 6801.3, e: 0.0042, i: 98.1, raan: 133.5, argp: 300.0, M0: 12.0 } },
  { id: 'fairing-a', name: 'Fairing half A', kind: 'body', model: 'fairing',
    role: 'Payload fairing shell', cat: 'FX 32-003E', size: 1.0,
    el: { a: 6712.0, e: 0.0071, i: 66.1, raan: 19.0, argp: 92.0, M0: 250.0 } },
  { id: 'nozzle-x', name: 'Nozzle extension', kind: 'body', model: 'nozzle',
    role: 'Engine part, jettisoned', cat: 'FX 30-108F', size: 0.9,
    el: { a: 6850.5, e: 0.0103, i: 51.7, raan: 276.0, argp: 210.0, M0: 300.0 } },
  { id: 'adapter', name: 'Payload adapter', kind: 'body', model: 'adapter',
    role: 'Dispenser ring, rideshare leftover', cat: 'FX 31-090K', size: 0.85,
    el: { a: 7015.0, e: 0.0016, i: 97.88, raan: 301.0, argp: 120.0, M0: 70.0 } },

  // ── Debris ──
  { id: 'frag-0417', name: 'Fragment 0417', kind: 'debris', model: 'rock',
    role: 'Debris, from a fictional breakup', cat: 'FX 27-001AQ', size: 0.7,
    el: { a: 7240.0, e: 0.012, i: 82.5, raan: 55.0, argp: 10.0, M0: 5.0 } },
  { id: 'frag-0532', name: 'Fragment 0532', kind: 'debris', model: 'shard',
    role: 'Debris, insulation panel', cat: 'FX 27-001BF', size: 0.75,
    el: { a: 7311.0, e: 0.018, i: 82.4, raan: 57.0, argp: 150.0, M0: 90.0 } },
  { id: 'bolt-cluster', name: 'Bolt cluster', kind: 'debris', model: 'bolts',
    role: 'Debris, separation hardware', cat: 'FX 31-014G', size: 0.6,
    el: { a: 6930.0, e: 0.0031, i: 97.5, raan: 42.0, argp: 77.0, M0: 333.0 } },
  { id: 'frag-0601', name: 'Fragment 0601', kind: 'debris', model: 'rock',
    role: 'Debris, from a fictional breakup', cat: 'FX 27-001CC', size: 0.6,
    el: { a: 7190.0, e: 0.009, i: 82.6, raan: 52.0, argp: 300.0, M0: 222.0 } },
  { id: 'panel-shred', name: 'Panel shred', kind: 'debris', model: 'shard',
    role: 'Debris, torn solar cell strip', cat: 'FX 29-040H', size: 0.8,
    el: { a: 7488.0, e: 0.031, i: 63.5, raan: 82.0, argp: 268.0, M0: 140.0 } },
  { id: 'frag-0779', name: 'Fragment 0779', kind: 'debris', model: 'rock',
    role: 'Debris, from a fictional breakup', cat: 'FX 27-001DT', size: 0.55,
    el: { a: 7402.0, e: 0.022, i: 82.3, raan: 60.0, argp: 45.0, M0: 12.0 } },
  { id: 'lens-cap', name: 'Lens cover', kind: 'debris', model: 'bolts',
    role: 'Debris, ejected sensor cover', cat: 'FX 30-071J', size: 0.5,
    el: { a: 6934.0, e: 0.0021, i: 53.1, raan: 198.0, argp: 10.0, M0: 60.0 } },
  { id: 'frag-0844', name: 'Fragment 0844', kind: 'debris', model: 'shard',
    role: 'Debris, foil blanket', cat: 'FX 28-012M', size: 0.65,
    el: { a: 41980.0, e: 0.0047, i: 0.9, raan: 12.0, argp: 200.0, M0: 79.0 } },
  { id: 'frag-0912', name: 'Fragment 0912', kind: 'debris', model: 'rock',
    role: 'Debris, from a fictional breakup', cat: 'FX 27-001EX', size: 0.7,
    el: { a: 7105.0, e: 0.006, i: 82.7, raan: 49.0, argp: 222.0, M0: 280.0 } },
];

// A fictional breakup cloud: fragments scattered around one parent orbit, so
// the field is dense. Seeded, so every visitor sees the same catalogue.
{
  let s = 20261205;
  const r = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  const models = ['shard', 'rock', 'bolts', 'shard', 'rock', 'bolts'];
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  for (let k = 0; k < 26; k++) {
    const num = String(1000 + Math.floor(r() * 8999)).padStart(4, '0');
    OBJECTS.push({
      id: `cloud-${k}`, name: `Fragment ${num}`, kind: 'debris', model: models[k % models.length],
      role: 'Debris, from a fictional breakup', cat: `FX 27-001${letters[k % 24]}${letters[Math.floor(k / 24) + 5]}`,
      size: 0.32 + r() * 0.3,
      el: { a: 7240 + (r() - 0.5) * 320, e: 0.004 + r() * 0.03, i: 82.5 + (r() - 0.5) * 0.9, raan: 55 + (r() - 0.5) * 6, argp: r() * 360, M0: r() * 360 },
    });
  }
}
