import { useState } from 'react'
import { Cable as CableIcon, Laptop, Monitor, SlidersHorizontal } from 'lucide-react'
import { CompatibilityPanel } from '../components/CompatibilityPanel'
import { ConnectionPreview } from '../components/ConnectionPreview'
import { SelectField } from '../components/SelectField'
import { cables, devices } from '../data/mockCatalog'
import { checkVideoConnection } from '../engine/checkVideoConnection'

const initial = {
  sourceDevice: 'laptop',
  sourcePort: 'hdmi',
  cable: 'hdmi',
  targetDevice: 'monitor',
  targetPort: 'hdmi',
}

const examples = [
  { label: 'HDMI', selection: initial },
  { label: 'DP Alt Mode', selection: { ...initial, sourcePort: 'usb-c-video', cable: 'usb-c-to-dp', targetPort: 'displayport' } },
  { label: 'USB-C Data Only', selection: { ...initial, sourcePort: 'usb-c-data', cable: 'usb-c-to-dp', targetPort: 'displayport' } },
  { label: 'USB-C ไม่ทราบสเปค', selection: { ...initial, sourcePort: 'usb-c-unknown', cable: 'usb-c-to-dp', targetPort: 'displayport' } },
]

export function VideoWorkbench() {
  const [selection, setSelection] = useState(initial)
  const sourceDevice = devices.find(({ id }) => id === selection.sourceDevice)
  const sourcePort = sourceDevice?.ports.find(({ id }) => id === selection.sourcePort)
  const targetDevice = devices.find(({ id }) => id === selection.targetDevice)
  const targetPort = targetDevice?.ports.find(({ id }) => id === selection.targetPort)
  const cable = cables.find(({ id }) => id === selection.cable)

  function changeDevice(side: 'source' | 'target', deviceId: string) {
    const device = devices.find(({ id }) => id === deviceId)
    const firstPort = device?.ports[0]
    if (device && firstPort) {
      setSelection((current) => ({
        ...current,
        [`${side}Device`]: device.id,
        [`${side}Port`]: firstPort.id,
      }))
    }
  }

  if (!sourceDevice || !sourcePort || !targetDevice || !targetPort || !cable) {
    return <main className="workspace"><p role="alert">ไม่พบข้อมูลอุปกรณ์ พอร์ต หรือสายที่เลือก</p></main>
  }

  const result = checkVideoConnection({ source: sourcePort, target: targetPort, cable, signalKind: 'video' })

  return (
    <main id="workspace" className="workspace">
      <div className="page-intro">
        <h1>ตรวจสอบการเชื่อมต่อวิดีโอ</h1>
        <p>เลือกอุปกรณ์ พอร์ต และสายเพื่อดูว่าสามารถส่งภาพถึงปลายทางได้หรือไม่</p>
      </div>

      <div className="workspace-grid">
        <div className="configuration-column">
          <section className="panel" aria-labelledby="configuration-title">
            <div className="panel-heading">
              <span className="section-icon"><SlidersHorizontal size={19} aria-hidden="true" /></span>
              <h2 id="configuration-title">ตั้งค่าการเชื่อมต่อ</h2>
            </div>

            <div className="configuration-fields">
              <fieldset>
                <legend><Laptop size={17} aria-hidden="true" /> อุปกรณ์ต้นทาง</legend>
                <div className="field-grid">
                  <SelectField id="source-device" label="อุปกรณ์ต้นทาง" value={sourceDevice.id} options={devices} onChange={(id) => changeDevice('source', id)} />
                  <SelectField id="source-port" label="พอร์ตต้นทาง" value={sourcePort.id} options={sourceDevice.ports} onChange={(id) => setSelection((current) => ({ ...current, sourcePort: id }))} />
                </div>
              </fieldset>

              <fieldset>
                <legend><CableIcon size={17} aria-hidden="true" /> สายเชื่อมต่อ</legend>
                <SelectField id="cable" label="ประเภทสาย" value={cable.id} options={cables} onChange={(id) => setSelection((current) => ({ ...current, cable: id }))} />
              </fieldset>

              <fieldset>
                <legend><Monitor size={17} aria-hidden="true" /> อุปกรณ์ปลายทาง</legend>
                <div className="field-grid">
                  <SelectField id="target-device" label="อุปกรณ์ปลายทาง" value={targetDevice.id} options={devices} onChange={(id) => changeDevice('target', id)} />
                  <SelectField id="target-port" label="พอร์ตปลายทาง" value={targetPort.id} options={targetDevice.ports} onChange={(id) => setSelection((current) => ({ ...current, targetPort: id }))} />
                </div>
              </fieldset>
            </div>

            <div className="example-picker">
              <p id="examples-label">ลองชุดตัวอย่าง</p>
              <div className="example-list" role="group" aria-labelledby="examples-label">
                {examples.map((example) => {
                  const preset = example.selection
                  const isSelected = preset.sourceDevice === selection.sourceDevice
                    && preset.sourcePort === selection.sourcePort
                    && preset.cable === selection.cable
                    && preset.targetDevice === selection.targetDevice
                    && preset.targetPort === selection.targetPort
                  return (
                    <button key={example.label} type="button" aria-pressed={isSelected} onClick={() => setSelection(preset)}>
                      {example.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </section>

          <ConnectionPreview sourceDevice={sourceDevice} sourcePort={sourcePort} cable={cable} targetDevice={targetDevice} targetPort={targetPort} />
        </div>

        <CompatibilityPanel result={result} />
      </div>
    </main>
  )
}
