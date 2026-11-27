import type {
  CableEnd,
  CableEndpoint,
  CableFlow,
  CompatibilityResult,
  Port,
  RuleId,
  RuleResult,
  RuleStatus,
  Signal,
  Specification,
  VideoConnection,
} from '../types/connection'
import { validateSpecifications } from '../validation/validateSpecifications'

type Finding = Omit<RuleResult, 'id'>

function summarize(id: RuleId, findings: readonly Finding[], success: string): RuleResult {
  const failures = findings.filter(({ status }) => status === 'fail')
  const unknowns = findings.filter(({ status }) => status === 'unknown')
  if (failures.length > 0) {
    return { id, status: 'fail', reason: failures.map(({ reason }) => reason).join(' ') }
  }
  if (unknowns.length > 0) {
    return { id, status: 'unknown', reason: unknowns.map(({ reason }) => reason).join(' ') }
  }
  return { id, status: 'pass', reason: success }
}

function connectorFit(port: Port, end: CableEnd, side: string): Finding {
  const { shape, form } = port.connector
  const cableConnector = end.connector
  if (shape !== 'unknown' && cableConnector.shape !== 'unknown' && shape !== cableConnector.shape) {
    return { status: 'fail', reason: `หัวสาย ${end.name} เสียบพอร์ต ${port.name} ที่${side}ไม่ได้ เพราะรูปทรงต่างกัน` }
  }
  if (form !== 'unknown' && form === cableConnector.form) {
    return { status: 'fail', reason: `หัวต่อที่${side}เป็นประเภทเดียวกัน จึงจับคู่หัวเสียบกับช่องรับไม่ได้` }
  }
  if ([shape, form, cableConnector.shape, cableConnector.form].includes('unknown')) {
    return { status: 'unknown', reason: `ยังระบุไม่ได้ว่าหัวสายเสียบเข้ากับพอร์ตที่${side}ได้หรือไม่` }
  }
  return { status: 'pass', reason: '' }
}

function directionFit(port: Port, expected: 'input' | 'output', side: string): Finding {
  const action = expected === 'output' ? 'ส่ง' : 'รับ'
  if (port.direction === 'unknown') {
    return { status: 'unknown', reason: `ยังไม่ทราบว่าพอร์ต${side}สามารถ${action}สัญญาณได้หรือไม่` }
  }
  if (port.direction !== expected && port.direction !== 'bidirectional') {
    return { status: 'fail', reason: `พอร์ต ${port.name} ที่${side}ไม่สามารถ${action}สัญญาณในทิศทางนี้ได้` }
  }
  return { status: 'pass', reason: '' }
}

function standardFit(port: Port, end: CableEnd, side: string): Finding {
  if (port.standards !== 'unknown' && port.standards.length === 0) {
    return { status: 'fail', reason: `พอร์ต ${port.name} ที่${side}ไม่มีมาตรฐานที่รองรับ` }
  }
  if (port.standards === 'unknown' || end.standard === 'unknown') {
    return { status: 'unknown', reason: `ยังไม่ทราบมาตรฐานของพอร์ตหรือหัวสายที่${side}` }
  }
  if (!port.standards.includes(end.standard)) {
    const standard = end.standard === 'dp-alt-mode' ? 'DisplayPort Alt Mode' : end.name
    return { status: 'fail', reason: `สายต้องใช้ ${standard} แต่พอร์ต ${port.name} ที่${side}ไม่รองรับ` }
  }
  return { status: 'pass', reason: '' }
}

function checkSignal(groups: readonly Specification<readonly Signal[]>[]): RuleResult {
  const known = groups.filter((signals) => signals !== 'unknown')
  const [first, ...rest] = known
  if (first && !first.some((signal) =>
    signal.kind === 'video' && rest.every((signals) =>
      signals.some((candidate) => candidate.kind === 'video' && candidate.format === signal.format),
    ),
  )) {
    return { id: 'signal', status: 'fail', reason: 'พอร์ตและสายที่ทราบสเปคไม่มีรูปแบบสัญญาณภาพที่รองรับร่วมกัน' }
  }
  if (known.length < groups.length) {
    return { id: 'signal', status: 'unknown', reason: 'ข้อมูลรูปแบบสัญญาณของพอร์ตหรือสายยังไม่ครบ' }
  }
  return { id: 'signal', status: 'pass', reason: 'ต้นทาง สาย และปลายทางรองรับรูปแบบสัญญาณภาพเดียวกัน' }
}

function videoCapability(port: Port, side: string): Finding {
  if (port.video === 'unknown') {
    return { status: 'unknown', reason: `ยังไม่ทราบว่าพอร์ต ${port.name} ที่${side}รองรับวิดีโอหรือไม่` }
  }
  if (port.video === 'unsupported') {
    return { status: 'fail', reason: `พอร์ต ${port.name} ที่${side}ไม่รองรับวิดีโอ` }
  }
  return { status: 'pass', reason: '' }
}

function checkSpecifications({ source, cable, target }: VideoConnection): RuleResult {
  const { a, b } = cable.ends
  const fields = [
    ['พอร์ตต้นทาง', [source.connector.shape, source.connector.form, source.direction, source.standards, source.signals, source.video]],
    ['สาย', [cable.flow, cable.signals, a.connector.shape, a.connector.form, a.standard, b.connector.shape, b.connector.form, b.standard]],
    ['พอร์ตปลายทาง', [target.connector.shape, target.connector.form, target.direction, target.standards, target.signals, target.video]],
  ] as const
  const missing = fields.filter(([, values]) => values.some((value) => value === 'unknown'))
  return missing.length > 0
    ? { id: 'specifications', status: 'unknown', reason: `สเปคที่ใช้ตัดสินยังไม่ครบใน${missing.map(([label]) => label).join(', ')}` }
    : { id: 'specifications', status: 'pass', reason: 'ระบุค่าที่ใช้ตรวจตามกฎพื้นฐานครบ' }
}

function flowFit(flow: CableFlow, sourceEnd: CableEndpoint): Finding {
  if (flow === 'unknown') return { status: 'unknown', reason: 'ยังไม่ทราบทิศทางที่สายรองรับ' }
  const selectedFlow = sourceEnd === 'a' ? 'a-to-b' : 'b-to-a'
  if (flow !== 'bidirectional' && flow !== selectedFlow) {
    return { status: 'fail', reason: 'สายส่งสัญญาณในทิศทางที่เลือกไม่ได้' }
  }
  return { status: 'pass', reason: '' }
}

function checkPlacement(connection: VideoConnection, endpoint: CableEndpoint): Omit<CompatibilityResult, 'specificationIssues'> {
  const { source, cable, target } = connection
  const sourceEnd = cable.ends[endpoint]
  const targetEnd = cable.ends[endpoint === 'a' ? 'b' : 'a']

  const rules: readonly RuleResult[] = [
    summarize('connector', [connectorFit(source, sourceEnd, 'ต้นทาง'), connectorFit(target, targetEnd, 'ปลายทาง')], 'หัวสายทั้งสองด้านเสียบเข้ากับพอร์ตที่เลือกได้'),
    summarize('direction', [directionFit(source, 'output', 'ต้นทาง'), directionFit(target, 'input', 'ปลายทาง')], 'พอร์ตต้นทางส่งสัญญาณได้ และพอร์ตปลายทางรับสัญญาณได้'),
    summarize('cable', [standardFit(source, sourceEnd, 'ต้นทาง'), standardFit(target, targetEnd, 'ปลายทาง'), flowFit(cable.flow, endpoint)], 'มาตรฐานที่ปลายสายทั้งสองด้านตรงกับพอร์ตตามทิศทางที่เลือก'),
    checkSignal([source.signals, cable.signals, target.signals]),
    summarize('video', [videoCapability(source, 'ต้นทาง'), videoCapability(target, 'ปลายทาง')], 'พอร์ตต้นทางและปลายทางรองรับวิดีโอ'),
    checkSpecifications(connection),
  ]

  const statuses = new Set<RuleStatus>(rules.map(({ status }) => status))
  if (statuses.has('fail')) return { status: 'incompatible', rules }
  if (statuses.has('unknown')) return { status: 'unknown', rules }
  return { status: 'compatible', rules }
}

export function checkVideoConnection(connection: VideoConnection): CompatibilityResult {
  const { cable, sourceCableEnd } = connection
  const specificationIssues = validateSpecifications(connection)
  const firstEnd = sourceCableEnd ?? (cable.flow === 'b-to-a' ? 'b' : 'a')
  const first = checkPlacement(connection, firstEnd)
  let result = first

  if (sourceCableEnd === undefined && (cable.flow === 'bidirectional' || cable.flow === 'unknown') && first.status !== 'compatible') {
    const reversed = checkPlacement(connection, 'b')
    if (reversed.status === 'compatible' || (first.status === 'incompatible' && reversed.status === 'unknown')) {
      result = reversed
    }
  }

  return {
    ...result,
    status: specificationIssues.length > 0 ? 'incompatible' : result.status,
    specificationIssues,
  }
}
