/**
 * Unofficial Cult scale 0xCF telemetry decoder.
 * Protocol based on https://github.com/anshuman852/occult (MIT).
 * No proprietary encrypted body-composition frames are decoded.
 */
export type CultReading = { kg: number; bpm: number | null; impedance: number | null; phase: 'weighing'|'body'; hex: string }
export function decodeCultFrame(hex: string): CultReading | null {
  if (typeof hex !== 'string' || !/^[0-9a-fA-F]{22}$/.test(hex)) return null
  const bytes = Array.from({ length: 11 }, (_, i) => parseInt(hex.slice(i*2,i*2+2),16))
  if (bytes[0] !== 0xcf) return null
  const checksum = bytes.slice(0,10).reduce((acc,n)=>acc^n,0)
  if (checksum !== bytes[10]) return null
  const kg = ((bytes[4]<<8)|bytes[3])/100
  if (!Number.isFinite(kg) || kg < 10 || kg > 250) return null
  const rawImpedance = (bytes[6]<<8)|bytes[5]
  const bpm = bytes[1]>=35 && bytes[1]<=220 ? bytes[1] : null
  return {kg,bpm,impedance:rawImpedance>=100 && rawImpedance<=5000?rawImpedance:null,phase:bytes[9]===1?'weighing':'body',hex:hex.toLowerCase()}
}
/**
 * Only announce readings after multiple consistent, valid weigh frames.
 * No remote, background or automatic profile assignment.
 */
export class StableScaleReading {
  private prev: number | null = null
  private seen = 0
  private since = 0
  private lastEmitted: number | null = null
  ingest(packet: CultReading | null, now: number): CultReading | null {
    if (!packet || packet.phase !== 'weighing') return null
    if (this.prev === null || Math.abs(this.prev-packet.kg) > .05 || now-this.since > 15000) {
      this.prev = packet.kg; this.seen = 1; this.since = now;return null
    }
    this.seen++
    if (this.seen < 3 || now-this.since < 1000 || this.lastEmitted !== null && Math.abs(this.lastEmitted-packet.kg)<.05) return null
    this.lastEmitted=packet.kg
    return packet
  }
  reset(){this.prev=null;this.seen=0;this.since=0;this.lastEmitted=null}
}
