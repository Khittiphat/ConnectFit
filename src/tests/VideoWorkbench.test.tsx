// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CompatibilityPanel } from '../components/CompatibilityPanel'
import { cables, devices } from '../data/mockCatalog'
import { checkVideoConnection } from '../engine/checkVideoConnection'
import { VideoWorkbench } from '../pages/VideoWorkbench'

let host: HTMLElement
let root: Root

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(() => root.unmount())
  host.remove()
  vi.unstubAllGlobals()
})

async function select(id: string, value: string) {
  const field = host.querySelector(`#${id}`)
  if (!(field instanceof HTMLSelectElement)) throw new Error(`Missing dropdown: ${id}`)
  await act(() => {
    field.value = value
    field.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

describe('VideoWorkbench UI', () => {
  it.each([
    ['usb-c-video', 'compatible', 'เชื่อมต่อได้เบื้องต้น', 'ผ่าน 6 / 6 กฎ'],
    ['usb-c-data', 'incompatible', 'เชื่อมต่อไม่ได้', 'ไม่รองรับวิดีโอ'],
    ['usb-c-unknown', 'unknown', 'ข้อมูลไม่เพียงพอ', 'ยังไม่ทราบมาตรฐาน'],
  ])('recomputes the visible result after selecting %s', async (port, status, heading, ruleText) => {
    await act(() => root.render(<VideoWorkbench />))
    expect(host.querySelector('[role="status"]')?.getAttribute('data-status')).toBe('compatible')

    await select('source-port', port)
    // The original HDMI cable no longer fits the selected USB-C port.
    expect(host.querySelector('[role="status"]')?.getAttribute('data-status')).toBe('incompatible')
    await select('target-port', 'displayport')
    await select('cable', 'usb-c-to-dp')

    const result = host.querySelector('[role="status"]')
    expect(result?.getAttribute('data-status')).toBe(status)
    expect(result?.textContent).toContain(heading)
    expect(host.querySelector('.result-panel')?.textContent).toContain(ruleText)
    expect(host.querySelector('.preview-path')?.textContent).toContain('USB-C to DisplayPort')
  })

  it('distinguishes invalid specifications from a connection rule failure in the result panel', async () => {
    const source = devices.find(({ id }) => id === 'laptop')?.ports[0]
    const target = devices.find(({ id }) => id === 'monitor')?.ports[0]
    const cable = cables.find(({ id }) => id === 'hdmi')
    if (!source || !target || !cable) throw new Error('Missing HDMI fixture')
    const result = checkVideoConnection({
      signalKind: 'video',
      source: { ...source, signals: [{ kind: 'video', format: 'vga-analog' }] },
      target,
      cable,
    })

    await act(() => root.render(<CompatibilityPanel result={result} />))

    expect(host.querySelector('[role="status"]')?.textContent).toContain('สเปคไม่ถูกต้อง')
    expect(host.querySelector('[role="status"] li')?.textContent).toContain('พอร์ตต้นทาง')
    expect(host.querySelector('.rule-list')?.textContent).toContain('ไม่มีรูปแบบสัญญาณภาพที่รองรับร่วมกัน')
  })
})
