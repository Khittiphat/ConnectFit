import type { Cable, CableEndpoint, DeviceDefinition, Port, SignalKind } from './connection'

export interface DeviceInstance {
  id: string
  definitionId: DeviceDefinition['id']
}

export interface PortReference {
  deviceInstanceId: DeviceInstance['id']
  portId: Port['id']
}

export interface CableInstance {
  id: string
  definitionId: Cable['id']
}

export interface WorkspaceConnection {
  id: string
  source: PortReference
  target: PortReference
  cableInstanceId: CableInstance['id']
  sourceCableEnd: CableEndpoint
  signalKind: SignalKind
}
