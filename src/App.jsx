import { MotionConfig } from 'framer-motion'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import DeckExplorer from './components/DeckExplorer'
import WatermarkShowcase from './components/WatermarkShowcase'
import CommissionFlow from './components/CommissionFlow'
import Testimonials from './components/Testimonials'
import Footer from './components/Footer'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Navbar />
      <main>
        <Hero />
        <DeckExplorer />
        <WatermarkShowcase />
        <CommissionFlow />
        <Testimonials />
      </main>
      <Footer />
    </MotionConfig>
  )
}
