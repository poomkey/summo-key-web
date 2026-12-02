const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'summo1234';

function generateKeyCode() {
  const part = () => crypto.randomBytes(2).toString('hex').toUpperCase();
  return `SUMMO-${part()}-${part()}-${part()}`;
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-admin-password');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const authHeader = req.headers['x-admin-password'];
  if (authHeader !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'รหัสผ่านแอดมินไม่ถูกต้อง' });
  }

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('hub_keys')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ keys: data });
  }

  if (req.method === 'POST') {
    const { action, days, amount, note, id, is_active } = req.body || {};

    if (action === 'create') {
      const validDays = Math.max(1, parseInt(days || 1, 10));
      const count = Math.min(Math.max(1, parseInt(amount || 1, 10)), 50);
      const expiresAt = new Date(Date.now() + validDays * 24 * 60 * 60 * 1000).toISOString();

      const rows = [];
      for (let i = 0; i < count; i++) {
        rows.push({
          key_code: generateKeyCode(),
          expires_at: expiresAt,
          is_active: true,
          note: note || ''
        });
      }

      const { data, error } = await supabase.from('hub_keys').insert(rows).select();
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ created: data });
    }

    if (action === 'reset_hwid' && id) {
      const { error } = await supabase.from('hub_keys').update({ hwid: null }).eq('id', id);
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ success: true });
    }

    if (action === 'toggle_active' && id) {
      const { error } = await supabase.from('hub_keys').update({ is_active: !is_active }).eq('id', id);
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ success: true });
    }

    if (action === 'delete' && id) {
      const { error } = await supabase.from('hub_keys').delete().eq('id', id);
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ success: true });
    }
  }

  return res.status(405).json({ error: 'Method Not Allowed' });
};
