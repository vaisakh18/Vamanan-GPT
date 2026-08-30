import Chatbot from './components/Chatbot'

/**
 * App — renders only the standalone Vamanan GPT chatbot card,
 * centered on a warm cream background.
 */
export default function App() {
  return (
    <main
      style={{
        width: '100%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Chatbot />
    </main>
  )
}
