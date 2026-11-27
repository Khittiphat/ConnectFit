import type { DeviceDefinition } from '../types/connection'
import type { DeviceInstance, PortReference } from '../types/workspace'

export function registerDeviceInstance(instances: readonly DeviceInstance[], instance: DeviceInstance) {
  if (instances.some(({ id }) => id === instance.id)) {
    throw new Error(`Duplicate device instance ID: ${instance.id}`)
  }
  return [...instances, instance]
}

export function resolvePortReference(
  reference: PortReference,
  instances: readonly DeviceInstance[],
  definitions: readonly DeviceDefinition[],
) {
  const instance = instances.find(({ id }) => id === reference.deviceInstanceId)
  if (!instance) return undefined

  const definition = definitions.find(({ id }) => id === instance.definitionId)
  const port = definition?.ports.find(({ id }) => id === reference.portId)
  return port ? { instance, port } : undefined
}
