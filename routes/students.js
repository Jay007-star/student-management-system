const router = require('express').Router()
const db = require('../db')

// Express 4 does not catch async errors by itself
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next)

function check(body = {}) {
  const errors = []
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: ['Request body must be a JSON object'], values: [] }
  }

  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const phone = typeof body.phone === 'string' ? body.phone.trim() : ''
  const course = typeof body.course === 'string' ? body.course.trim() : ''
  const age = Number(body.age)
  if (name.length < 3 || name.length > 100) errors.push('Name must be 3 to 100 characters')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150) errors.push('Valid email is required')
  if (!/^[6-9]\d{9}$/.test(phone)) errors.push('Phone must be a 10-digit mobile number')
  if (!Number.isInteger(age) || age < 15 || age > 60) errors.push('Age must be from 15 to 60')
  if (!course || course.length > 50) errors.push('Course is required (max 50 characters)')
  return { errors, values: [name, email, phone, age, course] }
}

const notFound = (res) => res.status(404).json({ message: 'Student not found' })
const parseId = (value) => {
  const id = Number(value)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

// Register
router.post('/', wrap(async (req, res) => {
  const { errors, values } = check(req.body)
  if (errors.length) return res.status(400).json({ errors })
  const [result] = await db.execute(
    'INSERT INTO students (name, email, phone, age, course) VALUES (?, ?, ?, ?, ?)', values)
  res.status(201).json({ message: 'Student registered', id: result.insertId })
}))

// Retrieve all, with optional ?search=
router.get('/', wrap(async (req, res) => {
  const rawSearch = req.query.search
  if (rawSearch !== undefined && typeof rawSearch !== 'string') {
    return res.status(400).json({ message: 'Search must be a single text value' })
  }
  const search = (rawSearch || '').trim()
  if (search.length > 100) return res.status(400).json({ message: 'Search must be 100 characters or fewer' })
  const like = `%${search}%`
  const [rows] = await db.execute(
    'SELECT * FROM students WHERE name LIKE ? OR email LIKE ? OR course LIKE ? ORDER BY id', [like, like, like])
  res.json(rows)
}))

// Retrieve one
router.get('/:id', wrap(async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(400).json({ message: 'Student id must be a positive integer' })
  const [rows] = await db.execute('SELECT * FROM students WHERE id = ?', [id])
  if (!rows.length) return notFound(res)
  res.json(rows[0])
}))

// Update
router.put('/:id', wrap(async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(400).json({ message: 'Student id must be a positive integer' })
  const { errors, values } = check(req.body)
  if (errors.length) return res.status(400).json({ errors })
  const [result] = await db.execute(
    'UPDATE students SET name = ?, email = ?, phone = ?, age = ?, course = ? WHERE id = ?',
    [...values, id])
  if (!result.affectedRows) return notFound(res)
  res.json({ message: 'Student updated' })
}))

// Delete
router.delete('/:id', wrap(async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(400).json({ message: 'Student id must be a positive integer' })
  const [result] = await db.execute('DELETE FROM students WHERE id = ?', [id])
  if (!result.affectedRows) return notFound(res)
  res.json({ message: 'Student deleted' })
}))

module.exports = router
