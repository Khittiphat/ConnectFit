import type {
  Cable,
  CableEnd,
  ConnectorShape,
  DeviceDefinition,
  InterfaceStandard,
  Port,
  Signal,
  VideoFormat,
} from '../types/connection'

// Mock Data: names and capabilities are fictional examples, not product specifications.
const hdmi = { name: 'HDMI', shape: 'hdmi-type-a', standard: 'hdmi', format: 'hdmi-digital' } as const
const dp = { name: 'DisplayPort', shape: 'displayport-full-size', standard: 'displayport', format: 'displayport-digital' } as const
const vga = { name: 'VGA', shape: 'vga-de15', standard: 'vga', format: 'vga-analog' } as const

interface VideoInterface {
  name: string
  shape: ConnectorShape
  standard: InterfaceStandard
  format: VideoFormat
}

function videoSignal(format: VideoFormat): Signal {
  return { kind: 'video', format }
}

function videoPort(spec: VideoInterface, direction: 'input' | 'output'): Port {
  return {
    id: spec.standard,
    name: spec.name,
    connector: { shape: spec.shape, form: 'receptacle' },
    direction,
    standards: [spec.standard],
    signals: [videoSignal(spec.format)],
    video: 'supported',
  }
}

function cableEnd(spec: VideoInterface): CableEnd {
  return {
    name: spec.name,
    connector: { shape: spec.shape, form: 'plug' },
    standard: spec.standard,
  }
}

function straightCable(spec: VideoInterface): Cable {
  return {
    id: spec.standard,
    name: `${spec.name} to ${spec.name}`,
    flow: 'bidirectional',
    ends: { a: cableEnd(spec), b: cableEnd(spec) },
    signals: [videoSignal(spec.format)],
  }
}

const usbC: VideoInterface = { ...dp, name: 'USB-C', shape: 'usb-type-c', standard: 'dp-alt-mode' }
const usbCVideo = videoPort(usbC, 'output')

export const devices: readonly DeviceDefinition[] = [
  {
    id: 'laptop',
    name: 'Laptop',
    kind: 'laptop',
    ports: [
      videoPort(hdmi, 'output'),
      { ...usbCVideo, id: 'usb-c-video', name: 'USB-C · DP Alt Mode', standards: ['usb', 'dp-alt-mode'] },
      {
        ...usbCVideo,
        id: 'usb-c-data',
        name: 'USB-C · Data Only',
        direction: 'bidirectional',
        standards: ['usb'],
        signals: [{ kind: 'data' }],
        video: 'unsupported',
      },
      {
        ...usbCVideo,
        id: 'usb-c-unknown',
        name: 'USB-C · Unknown Specs',
        direction: 'unknown',
        standards: 'unknown',
        signals: 'unknown',
        video: 'unknown',
      },
    ],
  },
  {
    id: 'desktop',
    name: 'Desktop PC',
    kind: 'desktop',
    ports: [videoPort(hdmi, 'output'), videoPort(dp, 'output'), videoPort(vga, 'output')],
  },
  {
    id: 'monitor',
    name: 'Monitor',
    kind: 'monitor',
    ports: [videoPort(hdmi, 'input'), videoPort(dp, 'input'), videoPort(vga, 'input')],
  },
  {
    id: 'projector',
    name: 'Projector',
    kind: 'projector',
    ports: [videoPort(hdmi, 'input'), videoPort(vga, 'input')],
  },
]

export const cables: readonly Cable[] = [
  straightCable(hdmi),
  straightCable(dp),
  straightCable(vga),
  {
    id: 'usb-c-to-dp',
    name: 'USB-C to DisplayPort',
    flow: 'a-to-b',
    ends: { a: cableEnd(usbC), b: cableEnd(dp) },
    signals: [videoSignal('displayport-digital')],
  },
]
