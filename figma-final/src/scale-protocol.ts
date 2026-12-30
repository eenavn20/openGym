/**
 * Unofficial Cult Smart Body Fat Scale CF telemetry protocol.
 * Reference: https://github.com/anshuman852/occult (MIT) and its CS-BF01 research.
 * On the foot-only 4-electrode unit, status 0x00 means SETTLED, 0x01 means
 * weighing. The previous decoder reversed this, discarding all settled frames.
 * No defensible heart-rate or impedance values are available on this model;
 * raw bytes 1/5/6 are not reported as physiological measurements.
 */
export type CultReading = { kg: number; bpm: null; impedance: null; phase: 'weighing'|'stable'; hex: string }
export function decodeCultFrame(hex: string): CultReading | null {
  if (typeof hex !== 'string' || !/^[0-9a-fA-F]{22}$/.test(hex)) return null
  const bytes = Array.from({ length: 11 }, (_, i) => parseInt(hex.slice(i * 2, i * 2 + 2), 16))
  if (bytes[0] !== 0xcf) return null
  if (bytes[9] !== 0x00 && bytes[9] !== 0x01) return null
  const checksum = bytes.slice(0, 10).reduce((acc, n) => acc ^ n, 0)
  if (checksum !== bytes[10]) return null
  const kg = ((bytes[4] << 8) | bytes[3]) / 100
  if (!Number.isFinite(kg) || kg < 10 || kg > 250) return null
  return { kg, bpm: null, impedance: null, phase: bytes[9] === 0x00 ? 'stable' : 'weighing', hex: hex.toLowerCase() }
}
/** Require >= 3 matching settled frames before presenting a reading to save.
 * Live weight is displayed independently and immediately from EVERY valid frame.
 */
export class StableScaleReading {
  private prev: number | null = null
  private seen = 0
  private since = 0
  private lastEmitted: number | null = null
  ingest(packet: CultReading | null, now: number): CultReading | null {
    if (!packet) return null
    if (packet.phase !== 'stable') {
      this.prev = null
      this.seen = 0
      return null
    }
    if (this.prev === null || Math.abs(this.prev - packet.kg) > .05 || now - this.since > 15000) {
      this.prev = packet.kg
      this.seen = 1
      this.since = now
      return null
    }
    this.seen++
    if (this.seen < 3 || (this.lastEmitted !== null && Math.abs(this.lastEmitted - packet.kg) < .05)) return null
    this.lastEmitted = packet.kg
    return packet
  }
  reset() { this.prev = null; this.seen = 0; this.since = 0; this.lastEmitted = null }
}
