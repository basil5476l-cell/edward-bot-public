import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion
} from '@whiskeysockets/baileys'
import pino from 'pino'
import express from 'express'

const app = express()
const PORT = process.env.PORT || 3000

app.get('/', (req, res) => {
  res.send('Edward Bot is running')
})

app.listen(PORT, () => {
  console.log('Server running on port', PORT)
})

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('./session')
  const { version } = await fetchLatestBaileysVersion()

  const sock = makeWASocket({
    version,
    auth: state,
    printQRInTerminal: false,
    logger: pino({ level: 'silent' }),
    browser: ['Edward', 'Chrome', '1.0.0']
  })

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update

    if (qr) {
      console.log('QR Code received')
    }

    if (connection === 'open') {
      console.log('✅ Edward Bot connected successfully')
    }

    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut
      console.log('Connection closed. Reconnecting...', shouldReconnect)
      if (shouldReconnect) {
        startBot()
      }
    }
  })

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0]
    if (!msg.message || msg.key.fromMe) return

    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || ''
    const from = msg.key.remoteJid

    if (text === 'ادوارد' || text === '.ادوارد' || text === '.قائمة') {
      await sock.sendMessage(from, {
        text: `السلام عليكم، أنا *إدوارد* 👋

البوت قيد التطوير حالياً.

الأوامر المتاحة حالياً:
• ادوارد
• .قائمة`
      })
    }
  })
}

startBot()