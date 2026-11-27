import { Check, CircleCheck, CircleHelp, CircleX, Info, ScanLine, X } from 'lucide-react'
import type { CompatibilityResult, CompatibilityStatus, RuleId, SpecificationLocation } from '../types/connection'

const summary: Record<CompatibilityStatus, { label: string; text: string; Icon: typeof CircleCheck }> = {
  compatible: { label: 'เชื่อมต่อได้เบื้องต้น', text: 'ชุดที่เลือกผ่านทุกเงื่อนไขวิดีโอของ Phase 1', Icon: CircleCheck },
  incompatible: { label: 'เชื่อมต่อไม่ได้', text: 'พบเงื่อนไขที่ทำให้ชุดนี้ส่งภาพไม่ได้ ดูเหตุผลในกฎที่ไม่ผ่านด้านล่าง', Icon: CircleX },
  unknown: { label: 'ข้อมูลไม่เพียงพอ', text: 'ต้องทราบสเปคเพิ่มเติมเพื่อสรุปว่าชุดนี้ส่งภาพได้หรือไม่', Icon: CircleHelp },
}

const ruleLabels: Record<RuleId, string> = {
  connector: 'ความเข้ากันได้ของหัวต่อ',
  direction: 'ทิศทางการส่งและรับ',
  cable: 'มาตรฐานของสาย',
  signal: 'รูปแบบสัญญาณ',
  video: 'การรองรับวิดีโอ',
  specifications: 'ความครบถ้วนของสเปค',
}

const ruleStates = {
  pass: { label: 'ผ่าน', Icon: Check },
  fail: { label: 'ไม่ผ่าน', Icon: X },
  unknown: { label: 'ไม่ทราบ', Icon: CircleHelp },
}

const specificationLocations: Record<SpecificationLocation, string> = {
  source: 'พอร์ตต้นทาง',
  target: 'พอร์ตปลายทาง',
  cable: 'สาย',
  'cable.a': 'หัวสาย A',
  'cable.b': 'หัวสาย B',
}

export function CompatibilityPanel({ result }: { result: CompatibilityResult }) {
  const { label, text, Icon } = summary[result.status]
  const passed = result.rules.filter((rule) => rule.status === 'pass').length
  const hasInvalidSpecifications = result.specificationIssues.length > 0

  return (
    <section className="panel result-panel" aria-labelledby="result-title">
      <div className="panel-heading">
        <span className="section-icon"><ScanLine size={19} aria-hidden="true" /></span>
        <h2 id="result-title">ผลตรวจสอบ</h2>
      </div>
      <div className="result-banner" data-status={result.status} role="status">
        <Icon size={23} aria-hidden="true" />
        <div>
          <p className="result-name">{hasInvalidSpecifications ? 'สเปคไม่ถูกต้อง' : label}</p>
          <p>{hasInvalidSpecifications ? 'แก้ไขข้อมูลสเปคก่อนนำผลไปใช้' : text}</p>
          {hasInvalidSpecifications && (
            <ul className="mt-2 list-disc pl-5 text-sm">
              {result.specificationIssues.map(({ location, code, reason }) => (
                <li key={`${location}-${code}-${reason}`}>{specificationLocations[location]} — {reason}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div id="validation" className="rules-heading">
        <h3>รายละเอียดกฎ</h3>
        <span>ผ่าน {passed} / {result.rules.length} กฎ</span>
      </div>
      <ul className="rule-list" aria-labelledby="validation">
        {result.rules.map((rule) => {
          const state = ruleStates[rule.status]
          return (
            <li className="rule-row" key={rule.id}>
              <span className="rule-icon" data-status={rule.status}><state.Icon size={15} aria-hidden="true" /></span>
              <div>
                <p className="rule-name">{ruleLabels[rule.id]}</p>
                <p className="rule-reason">{rule.reason}</p>
              </div>
              <span className="rule-state" data-status={rule.status}>{state.label}</span>
            </li>
          )
        })}
      </ul>
      <p className="scope-note">
        <Info size={16} aria-hidden="true" />
        ผลจากข้อมูลจำลองใช้ตรวจความเข้ากันได้เบื้องต้น การใช้งานจริงขึ้นอยู่กับสเปคของอุปกรณ์และสาย
      </p>
    </section>
  )
}
