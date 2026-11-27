import { ArrowRight, Boxes, Cable as CableIcon, Laptop, Monitor, Projector, Server } from 'lucide-react'
import type { Cable, DeviceDefinition, Port } from '../types/connection'

interface PreviewProps {
  sourceDevice: DeviceDefinition
  sourcePort: Port
  cable: Cable
  targetDevice: DeviceDefinition
  targetPort: Port
}

const deviceIcons = { laptop: Laptop, desktop: Server, monitor: Monitor, projector: Projector }

export function ConnectionPreview({ sourceDevice, sourcePort, cable, targetDevice, targetPort }: PreviewProps) {
  const SourceIcon = deviceIcons[sourceDevice.kind]
  const TargetIcon = deviceIcons[targetDevice.kind]

  return (
    <section className="panel" aria-labelledby="preview-title">
      <div className="panel-heading">
        <span className="section-icon"><Boxes size={19} aria-hidden="true" /></span>
        <h2 id="preview-title">ภาพรวมการเชื่อมต่อ</h2>
      </div>
      <ol className="preview-path" aria-label="เส้นทางสัญญาณจากต้นทางไปปลายทาง">
        <li>
          <div className="node-icon"><SourceIcon size={22} aria-hidden="true" /></div>
          <div><p className="node-label">ต้นทาง</p><p className="node-name">{sourceDevice.name}</p><p className="node-detail">{sourcePort.name}</p></div>
          <ArrowRight className="path-arrow" size={17} aria-hidden="true" />
        </li>
        <li>
          <div className="node-icon"><CableIcon size={22} aria-hidden="true" /></div>
          <div><p className="node-label">สายเชื่อมต่อ</p><p className="node-name">{cable.name}</p></div>
          <ArrowRight className="path-arrow" size={17} aria-hidden="true" />
        </li>
        <li>
          <div className="node-icon"><TargetIcon size={22} aria-hidden="true" /></div>
          <div><p className="node-label">ปลายทาง</p><p className="node-name">{targetDevice.name}</p><p className="node-detail">{targetPort.name}</p></div>
        </li>
      </ol>
    </section>
  )
}
