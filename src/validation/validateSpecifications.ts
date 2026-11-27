import type {
  Connection,
  Connector,
  ConnectorShape,
  InterfaceStandard,
  Port,
  Signal,
  Specification,
  SpecificationIssue,
  SpecificationLocation,
  VideoFormat,
} from '../types/connection'

// Only the connector variants and video formats represented in ConnectFit.
const interfaces: Record<InterfaceStandard, { shape: ConnectorShape; videoFormats: readonly VideoFormat[] }> = {
  hdmi: { shape: 'hdmi-type-a', videoFormats: ['hdmi-digital'] },
  displayport: { shape: 'displayport-full-size', videoFormats: ['displayport-digital'] },
  'dp-alt-mode': { shape: 'usb-type-c', videoFormats: ['displayport-digital'] },
  vga: { shape: 'vga-de15', videoFormats: ['vga-analog'] },
  usb: { shape: 'usb-type-c', videoFormats: [] },
}

type ReportIssue = (code: SpecificationIssue['code'], reason: string) => void

function readVideoFormats(signals: Specification<readonly Signal[]>, report: ReportIssue) {
  if (signals === 'unknown') return signals

  const formats: VideoFormat[] = []
  for (const signal of signals) {
    if (!['video', 'audio', 'data', 'network', 'power'].includes(signal.kind)) {
      report('signal-type', 'ชนิดสัญญาณไม่อยู่ในชุดค่าที่ระบบรองรับ')
    } else if (signal.kind === 'video') {
      if (Object.values(interfaces).some(({ videoFormats }) => videoFormats.includes(signal.format))) {
        formats.push(signal.format)
      } else {
        report('signal-type', `รูปแบบสัญญาณวิดีโอ ${signal.format} ไม่อยู่ในขอบเขตของระบบ`)
      }
    }
  }
  return formats
}

function validateInterface(
  connector: Connector,
  standards: Specification<readonly InterfaceStandard[]>,
  formats: Specification<readonly VideoFormat[]>,
  report: ReportIssue,
) {
  const { shape, form } = connector
  if (shape !== 'unknown' && !Object.values(interfaces).some((spec) => spec.shape === shape)) {
    report('connector-shape', `รูปทรงหัวต่อ ${shape} ไม่อยู่ในขอบเขตของระบบ`)
  }
  if (!['plug', 'receptacle', 'unknown'].includes(form)) {
    report('connector-form', 'ประเภทหัวต่อต้องเป็นหัวเสียบ ช่องรับ หรือไม่ทราบค่า')
  }
  if (standards === 'unknown') return

  const known = standards.filter((standard) => Object.hasOwn(interfaces, standard))
  if (known.length !== standards.length) {
    report('interface-standard', 'มีมาตรฐานที่ไม่อยู่ในขอบเขตของระบบ')
  }
  for (const standard of new Set(known)) {
    if (shape !== 'unknown' && interfaces[standard].shape !== shape) {
      report('standard-shape', `รูปทรง ${shape} ขัดกับมาตรฐาน ${standard} ตามโมเดลของระบบ`)
    }
  }
  if (formats === 'unknown') return

  for (const format of new Set(formats)) {
    if (!known.some((standard) => interfaces[standard].videoFormats.includes(format))) {
      report('signal-standard', `มาตรฐานที่ระบุไม่รองรับสัญญาณ ${format} ตามโมเดลของระบบ`)
    }
  }
}

function validatePort(port: Port, report: ReportIssue) {
  const formats = readVideoFormats(port.signals, report)
  validateInterface(port.connector, port.standards, formats, report)

  if (!['input', 'output', 'bidirectional', 'unknown'].includes(port.direction)) {
    report('port-direction', 'ทิศทางพอร์ตต้องเป็นรับ ส่ง สองทิศทาง หรือไม่ทราบค่า')
  }
  if (!['supported', 'unsupported', 'unknown'].includes(port.video)) {
    report('video-capability', 'สถานะการรองรับวิดีโอไม่อยู่ในชุดค่าที่ระบบรองรับ')
  } else if (formats !== 'unknown' && port.video !== 'unknown' && (port.video === 'supported') !== (formats.length > 0)) {
    report('video-capability', 'สถานะการรองรับวิดีโอขัดกับรายการสัญญาณที่ระบุ')
  }
}

export function validateSpecifications({ source, cable, target }: Connection): readonly SpecificationIssue[] {
  const issues: SpecificationIssue[] = []
  const reportAt = (location: SpecificationLocation): ReportIssue =>
    (code, reason) => { issues.push({ location, code, reason }) }

  validatePort(source, reportAt('source'))
  validatePort(target, reportAt('target'))

  const reportCable = reportAt('cable')
  const formats = readVideoFormats(cable.signals, reportCable)
  if (!['a-to-b', 'b-to-a', 'bidirectional', 'unknown'].includes(cable.flow)) {
    reportCable('cable-flow', 'ทิศทางสายต้องระบุ A ไป B, B ไป A, สองทิศทาง หรือไม่ทราบค่า')
  }
  for (const endpoint of ['a', 'b'] as const) {
    const { connector, standard } = cable.ends[endpoint]
    validateInterface(connector, standard === 'unknown' ? standard : [standard], formats, reportAt(`cable.${endpoint}`))
  }
  return issues
}
