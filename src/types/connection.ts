export type Specification<T> = T | 'unknown'

export type ConnectorShape = 'hdmi-type-a' | 'displayport-full-size' | 'usb-type-c' | 'vga-de15'
export type InterfaceStandard = 'hdmi' | 'displayport' | 'dp-alt-mode' | 'vga' | 'usb'
export type VideoFormat = 'hdmi-digital' | 'displayport-digital' | 'vga-analog'
export type SignalKind = 'video' | 'audio' | 'data' | 'network' | 'power'

export type Signal =
  | { kind: 'video'; format: VideoFormat }
  | { kind: Exclude<SignalKind, 'video'> }

export interface Connector {
  shape: Specification<ConnectorShape>
  form: Specification<'plug' | 'receptacle'>
}

export interface Port {
  id: string
  name: string
  connector: Connector
  direction: Specification<'input' | 'output' | 'bidirectional'>
  standards: Specification<readonly InterfaceStandard[]>
  signals: Specification<readonly Signal[]>
  video: Specification<'supported' | 'unsupported'>
}

export interface DeviceDefinition {
  id: string
  name: string
  kind: 'laptop' | 'desktop' | 'monitor' | 'projector'
  ports: readonly Port[]
}

export interface CableEnd {
  name: string
  connector: Connector
  standard: Specification<InterfaceStandard>
}

export type CableEndpoint = 'a' | 'b'
export type CableFlow = Specification<'a-to-b' | 'b-to-a' | 'bidirectional'>

export interface Cable {
  id: string
  name: string
  signals: Specification<readonly Signal[]>
  ends: Readonly<Record<CableEndpoint, CableEnd>>
  flow: CableFlow
}

export interface Adapter {
  id: string
  name: string
  input: CableEnd
  output: CableEnd
  inputSignals: Specification<readonly Signal[]>
  outputSignals: Specification<readonly Signal[]>
}

export interface Connection<T extends SignalKind = SignalKind> {
  signalKind: T
  source: Port
  cable: Cable
  target: Port
  sourceCableEnd?: CableEndpoint
}

export type VideoConnection = Connection<'video'>
export type CompatibilityStatus = 'compatible' | 'incompatible' | 'unknown'
export type RuleStatus = 'pass' | 'fail' | 'unknown'
export type RuleId = 'connector' | 'direction' | 'cable' | 'signal' | 'video' | 'specifications'

export interface RuleResult {
  id: RuleId
  status: RuleStatus
  reason: string
}

export interface CompatibilityResult {
  status: CompatibilityStatus
  rules: readonly RuleResult[]
  specificationIssues: readonly SpecificationIssue[]
}

export type SpecificationLocation = 'source' | 'target' | 'cable' | 'cable.a' | 'cable.b'

export interface SpecificationIssue {
  location: SpecificationLocation
  code:
    | 'connector-shape'
    | 'connector-form'
    | 'interface-standard'
    | 'standard-shape'
    | 'signal-type'
    | 'signal-standard'
    | 'video-capability'
    | 'port-direction'
    | 'cable-flow'
  reason: string
}
