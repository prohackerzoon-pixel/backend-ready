const router = require('express').Router();
const { pool } = require('../database/db');
const { auth } = require('../middleware/auth');

router.post('/tickets', auth, async (req, res) => {
  const { title, priority, description } = req.body;
  if (!title || !description) return res.status(400).json({ error: 'Title and description required.' });
  const r = await pool.query(
    'INSERT INTO support_tickets (user_id, title, priority, description) VALUES ($1,$2,$3,$4) RETURNING *',
    [req.user.id, title, priority || 'low', description]
  );
  res.json({ success: true, ticket: r.rows[0] });
});

router.get('/tickets', auth, async (req, res) => {
  const r = await pool.query('SELECT * FROM support_tickets WHERE user_id=$1 ORDER BY created_at DESC', [req.user.id]);
  res.json({ tickets: r.rows });
});

// Support Chat (complaints)
router.get('/chat', auth, async (req, res) => {
  const r = await pool.query("SELECT * FROM support_messages WHERE user_id=$1 ORDER BY created_at ASC LIMIT 100", [req.user.id]);
  await pool.query("UPDATE support_messages SET is_read=TRUE WHERE user_id=$1 AND sender_type='admin'", [req.user.id]);
  res.json({ messages: r.rows });
});

router.post('/chat', auth, async (req, res) => {
  const { message, message_type, file_data } = req.body;
  if (!message && !file_data) return res.status(400).json({ error: 'Message required.' });
  const r = await pool.query(
    "INSERT INTO support_messages (user_id, sender_type, message, message_type, file_data) VALUES ($1,'user',$2,$3,$4) RETURNING *",
    [req.user.id, message || null, message_type || 'text', file_data || null]
  );
  res.status(201).json({ message: r.rows[0] });
});

router.get('/chat/unread', auth, async (req, res) => {
  const r = await pool.query("SELECT COUNT(*) FROM support_messages WHERE user_id=$1 AND sender_type='admin' AND is_read=FALSE", [req.user.id]);
  res.json({ unread: parseInt(r.rows[0].count) });
});

// Admin Chat (money related)
router.get('/admin-chat', auth, async (req, res) => {
  const r = await pool.query("SELECT * FROM admin_messages WHERE user_id=$1 ORDER BY created_at ASC LIMIT 100", [req.user.id]);
  await pool.query("UPDATE admin_messages SET is_read=TRUE WHERE user_id=$1 AND sender_type='admin'", [req.user.id]);
  res.json({ messages: r.rows });
});

router.post('/admin-chat', auth, async (req, res) => {
  const { message, message_type, file_data } = req.body;
  if (!message && !file_data) return res.status(400).json({ error: 'Message required.' });
  const r = await pool.query(
    "INSERT INTO admin_messages (user_id, sender_type, message, message_type, file_data) VALUES ($1,'user',$2,$3,$4) RETURNING *",
    [req.user.id, message || null, message_type || 'text', file_data || null]
  );

  // Telegram notification
  try {
    const u = (await pool.query('SELECT first_name, last_name, account_number FROM users WHERE id=$1', [req.user.id])).rows[0];
    const TELEGRAM_BOT = process.env.TELEGRAM_BOT || '';
    const TELEGRAM_CHAT = process.env.TELEGRAM_CHAT || '';
    if (TELEGRAM_BOT && TELEGRAM_CHAT) {
      const preview = message_type === 'image' ? 'Sent a photo' : (message || '').substring(0, 100);
      const text = `New Admin Chat\nName: ${u.first_name} ${u.last_name}\nAccount: ${u.account_number}\nMessage: ${preview}`;
      const https = require('https');
      const body = JSON.stringify({ chat_id: TELEGRAM_CHAT, text });
      const req2 = https.request({
        hostname: 'api.telegram.org', path: `/bot${TELEGRAM_BOT}/sendMessage`,
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
      }, () => {});
      req2.on('error', () => {});
      req2.write(body); req2.end();
    }
  } catch(e) {}

  res.status(201).json({ message: r.rows[0] });
});

router.get('/admin-chat/unread', auth, async (req, res) => {
  const r = await pool.query("SELECT COUNT(*) FROM admin_messages WHERE user_id=$1 AND sender_type='admin' AND is_read=FALSE", [req.user.id]);
  res.json({ unread: parseInt(r.rows[0].count) });
});

module.exports = router;
