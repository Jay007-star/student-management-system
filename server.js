const express = require('express')
const fs = require('node:fs')
const path = require('node:path')
const db = require('./db')
const students = require('./routes/students')

const app = express()
const clientBuild = path.join(__dirname, 'client', 'dist')

app.disable('x-powered-by')
app.use(express.json({ limit: '10kb' }))
app.get('/health', async (req, res, next) => {
  try {
    await db.query('SELECT 1')
    res.json({ status: 'ok', database: 'connected' })
  } catch (err) {
    next(err)
  }
})
app.use('/api/students', students)
app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }))

if (fs.existsSync(path.join(clientBuild, 'index.html'))) {
  app.use(express.static(clientBuild))
  app.get('*', (req, res, next) => {
    res.sendFile(path.join(clientBuild, 'index.html'), (err) => {
      if (err) next(err)
    })
  })
} else {
  app.get('/', (req, res) => res.json({ message: 'Student Management API is running' }))
  app.use((req, res) => res.status(404).json({ message: 'Route not found' }))
}

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Email already registered' })
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Request body is too large' })
  if (err.type === 'entity.parse.failed' || err.status === 400) {
    return res.status(400).json({ message: 'Invalid JSON request body' })
  }
  console.error(err)
  res.status(500).json({ message: 'Server error' })
})

async function start() {
  try {
    await db.query('SELECT 1')
    await db.query('SELECT id FROM students LIMIT 0')
    const port = Number.parseInt(process.env.PORT || '3000', 10)
    const server = app.listen(port, () => {
      console.log('MySQL connected and students table is ready')
      console.log(`Server running on http://localhost:${port}`)
    })

    const shutdown = () => {
      server.close(async () => {
        await db.end()
        process.exit(0)
      })
    }
    process.once('SIGINT', shutdown)
    process.once('SIGTERM', shutdown)
  } catch (err) {
    console.error('Database startup check failed:', err.message)
    await db.end()
    process.exit(1)
  }
}

if (require.main === module) start()

module.exports = { app, start }
