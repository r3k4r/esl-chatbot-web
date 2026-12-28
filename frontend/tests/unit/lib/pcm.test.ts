import { describe, expect, it } from 'vitest'
import { LIVE_OUT_RATE, asksForSlow, base64ToFloat32, bytesToBase64, createStretcher, joinPcm, trimQuiet } from '~/lib/pcm'

describe('pcm helpers', () => {
  it('hears a learner asking for slower or easier English', () => {
    for (const s of ['Please speak more slowly', "I'm a beginner.", "I don't know anything", 'تکایە هێواشتر قسە بکە']) expect(asksForSlow(s)).toBe(true)
    for (const s of ['You speak too slow', 'Can you talk faster?', 'I know the answer', '']) expect(asksForSlow(s)).toBe(false)
  })

  it('plays speech slower at the same pitch, without clicks, whatever the chunk size', () => {
    const hz = 200
    const tone = Float32Array.from({ length: LIVE_OUT_RATE }, (_, i) => 0.5 * Math.sin((2 * Math.PI * hz * i) / LIVE_OUT_RATE))
    const stretcher = createStretcher(0.8)
    const out: number[] = []
    for (let i = 0; i < tone.length; i += 1000) out.push(...stretcher.push(tone.slice(i, i + 1000)))
    out.push(...stretcher.finish())

    expect(out.length / tone.length).toBeCloseTo(1.25, 1)
    const middle = out.slice(1000, LIVE_OUT_RATE)
    const rising = middle.filter((v, i) => i > 0 && middle[i - 1]! < 0 && v >= 0).length
    expect(Math.abs(rising / (middle.length / LIVE_OUT_RATE) - hz)).toBeLessThan(5)
    const biggestStep = Math.max(...middle.slice(1).map((v, i) => Math.abs(v - middle[i]!)))
    expect(biggestStep).toBeLessThan(0.04) // the tone itself moves 0.026 a sample
    expect(stretcher.finish().length).toBe(0)
  })

  it('round-trips Int16 PCM through base64 to float samples', () => {
    const pcm = new Int16Array([0, 16384, -16384, 32767, -32768])
    const out = base64ToFloat32(bytesToBase64(new Uint8Array(pcm.buffer)))
    expect(Array.from(out)).toEqual([0, 0.5, -0.5, 32767 / 32768, -1])
  })

  it('base64-encodes large buffers without overflowing the call stack', () => {
    const big = new Uint8Array(200_000).fill(7)
    expect(atob(bytesToBase64(big)).length).toBe(200_000)
  })

  it('trims the quiet around the learner\'s words, keeping a little padding', () => {
    const c = (rms: number, v: number) => ({ pcm: new Int16Array([v]), rms })
    const chunks = [c(0, 1), c(0, 2), c(0, 3), c(0.1, 4), c(0.2, 5), c(0, 6), c(0, 7), c(0, 8)]
    expect(trimQuiet(chunks, 0.05, 1).map((x) => x[0])).toEqual([3, 4, 5, 6])
    expect(trimQuiet([c(0, 1), c(0.01, 2)], 0.05)).toEqual([])
  })

  it('joins chunks and keeps only the newest samples', () => {
    const chunks = [new Int16Array([1, 2, 3]), new Int16Array([4, 5]), new Int16Array([6, 7, 8])]
    expect(Array.from(joinPcm(chunks, 100))).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(Array.from(joinPcm(chunks, 4))).toEqual([5, 6, 7, 8])
  })
})
