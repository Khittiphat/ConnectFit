import { describe, expect, it } from 'vitest'
import { cables, devices } from '../data/mockCatalog'
import { checkVideoConnection } from '../engine/checkVideoConnection'
import type { Cable, Port, RuleId, VideoConnection } from '../types/connection'

function port(deviceId: string, portId: string): Port {
  const found = devices.find(({ id }) => id === deviceId)?.ports.find(({ id }) => id === portId)
  if (!found) throw new Error(`Missing mock port: ${deviceId}/${portId}`)
  return found
}

function cable(cableId: string): Cable {
  const found = cables.find(({ id }) => id === cableId)
  if (!found) throw new Error(`Missing mock cable: ${cableId}`)
  return found
}

const hdmi: VideoConnection = {
  signalKind: 'video',
  source: port('laptop', 'hdmi'),
  cable: cable('hdmi'),
  target: port('monitor', 'hdmi'),
}

function usbC(portId: string): VideoConnection {
  return {
    signalKind: 'video',
    source: port('laptop', portId),
    cable: cable('usb-c-to-dp'),
    target: port('monitor', 'displayport'),
  }
}

function ruleStatus(connection: VideoConnection, rule: RuleId) {
  return checkVideoConnection(connection).rules.find(({ id }) => id === rule)?.status
}

describe('checkVideoConnection', () => {
  it.each([
    ['HDMI', 'hdmi', 'monitor'],
    ['DisplayPort', 'displayport', 'monitor'],
    ['VGA', 'vga', 'projector'],
  ])('accepts %s when all six rules pass', (_, id, targetId) => {
    const result = checkVideoConnection({
      signalKind: 'video',
      source: port('desktop', id),
      cable: cable(id),
      target: port(targetId, id),
    })
    expect(result.status).toBe('compatible')
    expect(result.rules).toHaveLength(6)
    expect(result.rules.every(({ status, reason }) => status === 'pass' && reason.length > 0)).toBe(true)
  })

  it('rejects a plug with the wrong shape', () => {
    const connection = { ...hdmi, target: port('monitor', 'displayport') }
    expect(checkVideoConnection(connection).status).toBe('incompatible')
    expect(ruleStatus(connection, 'connector')).toBe('fail')
  })

  it('rejects USB-C with Data Only although the plugs fit', () => {
    const connection = usbC('usb-c-data')
    expect(checkVideoConnection(connection).status).toBe('incompatible')
    expect(ruleStatus(connection, 'connector')).toBe('pass')
    expect(ruleStatus(connection, 'cable')).toBe('fail')
    expect(ruleStatus(connection, 'video')).toBe('fail')
  })

  it('accepts USB-C with DisplayPort Alt Mode', () => {
    expect(checkVideoConnection(usbC('usb-c-video')).status).toBe('compatible')
  })

  it('rejects a reversed source and target even with matching HDMI plugs', () => {
    const connection = { ...hdmi, source: hdmi.target, target: hdmi.source }
    expect(checkVideoConnection(connection).status).toBe('incompatible')
    expect(ruleStatus(connection, 'connector')).toBe('pass')
    expect(ruleStatus(connection, 'direction')).toBe('fail')
  })

  it('returns unknown for USB-C with insufficient specifications', () => {
    const connection = usbC('usb-c-unknown')
    expect(checkVideoConnection(connection).status).toBe('unknown')
    expect(ruleStatus(connection, 'connector')).toBe('pass')
    expect(ruleStatus(connection, 'specifications')).toBe('unknown')
  })

  it('rejects a known mismatch even if other specifications are unknown', () => {
    const connection = { ...usbC('usb-c-unknown'), target: hdmi.target }
    expect(checkVideoConnection(connection).status).toBe('incompatible')
    expect(ruleStatus(connection, 'connector')).toBe('fail')
    expect(ruleStatus(connection, 'specifications')).toBe('unknown')
  })

  it('checks the signal format independently of the connector and standard', () => {
    const target: Port = { ...hdmi.target, signals: [{ kind: 'video', format: 'vga-analog' }] }
    const connection = { ...hdmi, target }
    expect(ruleStatus(connection, 'connector')).toBe('pass')
    expect(ruleStatus(connection, 'cable')).toBe('pass')
    expect(ruleStatus(connection, 'signal')).toBe('fail')
    expect(checkVideoConnection(connection).status).toBe('incompatible')
  })

  it('requires the same video format across the entire connection', () => {
    const source: Port = { ...hdmi.source, signals: [{ kind: 'video', format: 'hdmi-digital' }, { kind: 'video', format: 'vga-analog' }] }
    const target: Port = { ...hdmi.target, signals: [{ kind: 'video', format: 'vga-analog' }, { kind: 'video', format: 'displayport-digital' }] }
    const link: Cable = { ...hdmi.cable, signals: [{ kind: 'video', format: 'hdmi-digital' }, { kind: 'video', format: 'displayport-digital' }] }
    const connection = { ...hdmi, source, target, cable: link }
    expect(ruleStatus(connection, 'signal')).toBe('fail')
    expect(checkVideoConnection(connection).status).toBe('incompatible')
  })

  it('keeps the result unknown when the cable signal specifications are missing', () => {
    const link: Cable = { ...hdmi.cable, signals: 'unknown' }
    const connection = { ...hdmi, cable: link }
    expect(ruleStatus(connection, 'signal')).toBe('unknown')
    expect(ruleStatus(connection, 'specifications')).toBe('unknown')
    expect(checkVideoConnection(connection).status).toBe('unknown')
  })

  it('rejects a directional USB-C cable when its ends are reversed', () => {
    const source: Port = { ...port('desktop', 'displayport'), direction: 'bidirectional' }
    const target: Port = { ...port('laptop', 'usb-c-video'), direction: 'bidirectional' }
    const connection = { ...usbC('usb-c-video'), source, target }
    expect(ruleStatus(connection, 'direction')).toBe('pass')
    expect(ruleStatus(connection, 'connector')).toBe('fail')
    expect(checkVideoConnection(connection).status).toBe('incompatible')
  })

  it('does not infer compatibility from display names', () => {
    const source = { ...hdmi.source, name: 'VGA' }
    const target = { ...hdmi.target, name: 'USB-C' }
    expect(checkVideoConnection({ ...hdmi, source, target }).status).toBe('compatible')
  })
})

describe('Phase 1.1 regressions', () => {
  const asymmetric = cable('usb-c-to-dp')
  const reverseDisplayPort: VideoConnection = {
    signalKind: 'video',
    source: port('desktop', 'displayport'),
    cable: asymmetric,
    target: { ...port('laptop', 'usb-c-video'), direction: 'input' },
  }

  it('rejects a declared HDMI path with VGA signals even if all connection rules pass', () => {
    const signals = [{ kind: 'video', format: 'vga-analog' }] as const
    const result = checkVideoConnection({
      ...hdmi,
      source: { ...hdmi.source, signals },
      target: { ...hdmi.target, signals },
      cable: { ...hdmi.cable, signals },
    })

    expect(result.status).toBe('incompatible')
    expect(result.rules.every(({ status }) => status === 'pass')).toBe(true)
    expect(result.specificationIssues).toEqual(expect.arrayContaining(
      ['source', 'target', 'cable.a', 'cable.b'].map((location) =>
        expect.objectContaining({ location, code: 'signal-standard' })),
    ))
  })

  it('rejects known empty port standards despite an unknown cable standard', () => {
    const connection: VideoConnection = {
      ...hdmi,
      source: { ...hdmi.source, standards: [], signals: 'unknown', video: 'unknown' },
      cable: { ...hdmi.cable, ends: { ...hdmi.cable.ends, a: { ...hdmi.cable.ends.a, standard: 'unknown' } } },
      sourceCableEnd: 'a',
    }
    const result = checkVideoConnection(connection)

    expect(result.status).toBe('incompatible')
    expect(result.specificationIssues).toEqual([])
    expect(ruleStatus(connection, 'cable')).toBe('fail')
    expect(ruleStatus(connection, 'specifications')).toBe('unknown')
  })

  it('rejects an empty signal list even if another signal list is unknown', () => {
    const connection: VideoConnection = {
      ...hdmi,
      source: { ...hdmi.source, signals: 'unknown' },
      cable: { ...hdmi.cable, signals: [] },
    }
    const result = checkVideoConnection(connection)

    expect(result.status).toBe('incompatible')
    expect(result.specificationIssues).toEqual([])
    expect(ruleStatus(connection, 'signal')).toBe('fail')
  })

  it('keeps an unknown connector shape unresolved without inferring it from the standard', () => {
    const connection: VideoConnection = {
      ...hdmi,
      source: { ...hdmi.source, connector: { ...hdmi.source.connector, shape: 'unknown' } },
    }
    expect(checkVideoConnection(connection).status).toBe('unknown')
    expect(ruleStatus(connection, 'connector')).toBe('unknown')
  })

  it('reports two plugs as a connection failure even with an unknown connector shape', () => {
    const connection: VideoConnection = {
      ...hdmi,
      source: { ...hdmi.source, connector: { shape: 'unknown', form: 'plug' } },
    }
    const result = checkVideoConnection(connection)
    expect(result.status).toBe('incompatible')
    expect(result.specificationIssues).toEqual([])
    expect(ruleStatus(connection, 'connector')).toBe('fail')
  })

  it('tries both physical placements for an unknown cable direction', () => {
    const connection: VideoConnection = {
      ...reverseDisplayPort,
      cable: { ...asymmetric, flow: 'unknown' },
    }
    expect(checkVideoConnection(connection).status).toBe('unknown')
    expect(ruleStatus(connection, 'connector')).toBe('pass')
    expect(ruleStatus(connection, 'cable')).toBe('unknown')
  })

  it('rejects unknown cable direction when neither physical placement can fit', () => {
    const connection: VideoConnection = {
      ...hdmi,
      cable: { ...asymmetric, flow: 'unknown' },
    }
    expect(checkVideoConnection(connection).status).toBe('incompatible')
    expect(ruleStatus(connection, 'connector')).toBe('fail')
  })

  it('rejects explicitly reversed placement of a unidirectional cable even when the ends fit', () => {
    const connection: VideoConnection = { ...reverseDisplayPort, sourceCableEnd: 'b' }
    expect(checkVideoConnection(connection).status).toBe('incompatible')
    expect(ruleStatus(connection, 'connector')).toBe('pass')
    expect(ruleStatus(connection, 'cable')).toBe('fail')
  })

  it('accepts a declared B-to-A cable in its supported direction', () => {
    const connection: VideoConnection = {
      ...reverseDisplayPort,
      cable: { ...asymmetric, flow: 'b-to-a' },
    }
    expect(checkVideoConnection(connection).status).toBe('compatible')
  })

  it('finds a reversed physical placement for an asymmetric bidirectional cable', () => {
    const connection: VideoConnection = {
      ...reverseDisplayPort,
      cable: { ...asymmetric, flow: 'bidirectional' },
    }
    expect(checkVideoConnection(connection).status).toBe('compatible')
    expect(checkVideoConnection({ ...connection, sourceCableEnd: 'a' }).status).toBe('incompatible')
  })

  it('rejects a known signal conflict even with unknown fields elsewhere', () => {
    const connection: VideoConnection = {
      ...hdmi,
      source: { ...hdmi.source, direction: 'unknown', signals: [{ kind: 'video', format: 'vga-analog' }] },
      target: { ...hdmi.target, signals: 'unknown' },
      cable: { ...hdmi.cable, signals: 'unknown' },
    }
    const result = checkVideoConnection(connection)
    expect(ruleStatus(connection, 'signal')).toBe('unknown')
    expect(result.status).toBe('incompatible')
    expect(result.specificationIssues).toEqual([
      expect.objectContaining({ location: 'source', code: 'signal-standard' }),
    ])
  })
})
