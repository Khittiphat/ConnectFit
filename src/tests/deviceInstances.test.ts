import { describe, expect, it } from 'vitest'
import { devices } from '../data/mockCatalog'
import { registerDeviceInstance, resolvePortReference } from '../utils/deviceInstances'

describe('Workspace device instances', () => {
  const first = { id: 'laptop-1', definitionId: 'laptop' }
  const second = { id: 'laptop-2', definitionId: 'laptop' }
  const instances = registerDeviceInstance([first], second)

  it('resolves two ports with the same port ID to distinct device instances', () => {
    const firstHdmi = resolvePortReference({ deviceInstanceId: first.id, portId: 'hdmi' }, instances, devices)
    const secondHdmi = resolvePortReference({ deviceInstanceId: second.id, portId: 'hdmi' }, instances, devices)

    expect(firstHdmi).toMatchObject({ instance: first, port: { id: 'hdmi' } })
    expect(secondHdmi).toMatchObject({ instance: second, port: { id: 'hdmi' } })
  })

  it('rejects duplicate device instance IDs when registering', () => {
    expect(() => registerDeviceInstance(instances, { ...second, definitionId: 'monitor' })).toThrow('Duplicate device instance ID')
    expect(instances).toEqual([first, second])
  })

  it('does not resolve a missing port or an instance outside the workspace', () => {
    expect(resolvePortReference({ deviceInstanceId: first.id, portId: 'vga' }, instances, devices)).toBeUndefined()
    expect(resolvePortReference({ deviceInstanceId: 'missing', portId: 'hdmi' }, instances, devices)).toBeUndefined()
  })
})
