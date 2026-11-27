import { describe, expect, it } from 'vitest'
import { cables, devices } from '../data/mockCatalog'
import type { Port, VideoConnection } from '../types/connection'
import { validateSpecifications } from '../validation/validateSpecifications'

const source = devices.find(({ id }) => id === 'laptop')?.ports.find(({ id }) => id === 'usb-c-video')
const target = devices.find(({ id }) => id === 'monitor')?.ports.find(({ id }) => id === 'displayport')
const cable = cables.find(({ id }) => id === 'usb-c-to-dp')
if (!source || !target || !cable) throw new Error('Missing USB-C video fixture')

const connection: VideoConnection = { source, cable, target, signalKind: 'video' }

describe('Specification validator', () => {
  it('allows a USB-C connector to declare USB and DP Alt Mode along with different signal kinds', () => {
    const port: Port = { ...connection.source, signals: [...(connection.source.signals === 'unknown' ? [] : connection.source.signals), { kind: 'data' }] }
    expect(validateSpecifications({ ...connection, source: port })).toEqual([])
  })

  it('flags a known shape and standard conflict despite unknown signal metadata', () => {
    const link = connection.cable
    const issues = validateSpecifications({
      ...connection,
      cable: { ...link, signals: 'unknown', ends: { ...link.ends, b: { ...link.ends.b, standard: 'hdmi' } } },
    })
    expect(issues).toEqual([expect.objectContaining({ location: 'cable.b', code: 'standard-shape' })])
  })

  it.each(['supported', 'unsupported'] as const)('flags a %s video declaration contradicted by the signal list', (video) => {
    const signals = video === 'supported' ? [] : connection.source.signals
    const issues = validateSpecifications({ ...connection, source: { ...connection.source, video, signals } })
    expect(issues).toEqual([expect.objectContaining({ location: 'source', code: 'video-capability' })])
  })

  it('reports out-of-range connector form, port direction, and cable flow as specification errors', () => {
    const { source, cable } = connection
    const issues = validateSpecifications({
      ...connection,
      source: {
        ...source,
        connector: { ...source.connector, form: 'other' as Port['connector']['form'] },
        direction: 'other' as Port['direction'],
      },
      cable: { ...cable, flow: 'other' as typeof cable.flow },
    })
    expect(issues).toEqual([
      expect.objectContaining({ location: 'source', code: 'connector-form' }),
      expect.objectContaining({ location: 'source', code: 'port-direction' }),
      expect.objectContaining({ location: 'cable', code: 'cable-flow' }),
    ])
  })
})
