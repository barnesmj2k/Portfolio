import { Routes, Route } from 'react-router-dom'
import FlipShell from './components/FlipShell'

export default function App() {
  return (
    <Routes>
      <Route path="/*" element={<FlipShell />} />
    </Routes>
  )
}
