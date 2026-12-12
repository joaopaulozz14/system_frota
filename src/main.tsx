import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// O Bootstrap precisa vir antes dos estilos do projeto, senão ele sobrescreve as nossas regras
import 'bootstrap/dist/css/bootstrap.min.css'
import './index.css'
import './App.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
