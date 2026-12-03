import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import {hosted} from './api/judgeAccess'
import {JudgeAccess} from './JudgeAccess'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {hosted ? <JudgeAccess><App /></JudgeAccess> : <App />}
  </StrictMode>,
)
