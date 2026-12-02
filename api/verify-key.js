const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method !== 'POST') {
    return res.status(405).json({ valid: false, reason: 'Method Not Allowed' });
  }

  const { key, hwid } = req.body || {};
  if (!key || !hwid) {
    return res.status(400).json({ valid: false, reason: 'กรุณากรอกคีย์ให้ครบถ้วน' });
  }

  const { data, error } = await supabase
    .from('hub_keys')
    .select('*')
    .eq('key_code', String(key).trim())
    .single();

  if (error || !data) {
    return res.status(200).json({ valid: false, reason: 'ไม่พบคีย์นี้ในระบบ' });
  }

  if (!data.is_active) {
    return res.status(200).json({ valid: false, reason: 'คีย์นี้ถูกระงับการใช้งานแล้ว' });
  }

  if (new Date(data.expires_at) < new Date()) {
    return res.status(200).json({ valid: false, reason: 'คีย์หมดอายุแล้ว' });
  }

  if (!data.hwid) {
    await supabase.from('hub_keys').update({ hwid: String(hwid) }).eq('id', data.id);
  } else if (data.hwid !== String(hwid)) {
    return res.status(200).json({ valid: false, reason: 'คีย์นี้ผูกกับเครื่องอื่นแล้ว' });
  }

  return res.status(200).json({
    valid: true,
    expiresAt: data.expires_at
  });
};
