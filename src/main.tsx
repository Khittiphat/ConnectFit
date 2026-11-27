import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AppLayout } from './layouts/AppLayout'
import { VideoWorkbench } from './pages/VideoWorkbench'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppLayout>
      <VideoWorkbench />
    </AppLayout>
  </StrictMode>,
)
