const axios = require('axios');
const crypto = require('crypto');

const HEX_KEY = Buffer.from("32656534343831396539623435393838343531343130363762323831363231383734643064356437616639643866376530306331653534373135623764316533", "hex");

function generatePassword() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let rand = '';
    for (let i = 0; i < 10; i++) rand += chars.charAt(Math.floor(Math.random() * chars.length));
    return `Necxaa${rand}-TEAM`; 
}

// FUNGSI BUAT 1 AKUN
async function createOneAccount(name, region) {
    const password = generatePassword();
    const payload = JSON.stringify({ app_id: 100067, client_type: 2, password: password, source: 2 });
    const hmac = crypto.createHmac('sha256', HEX_KEY);
    hmac.update(payload);
    const signature = hmac.digest('hex');

    try {
        const reg = await axios.post('https://100067.connect.garena.com/api/v2/oauth/guest:register', payload, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Linux; Android 12; SM-G991B)',
                'Content-Type': 'application/json; charset=utf-8',
                'Authorization': `Signature ${signature}`,
                'X-Forwarded-For': `${Math.floor(Math.random()*255)}.${Math.floor(Math.random()*255)}.1.1`
            }
        });
        if (reg.data && reg.data.data && reg.data.data.uid) {
            const uid = reg.data.data.uid;
            const tokenParams = new URLSearchParams({
                uid: uid, password: password, response_type: 'token', client_type: '2',
                client_secret: HEX_KEY.toString('utf-8'), client_id: '100067'
            });
            const tok = await axios.post('https://100067.connect.garena.com/oauth/guest/token/grant', tokenParams.toString(), {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            });
            if (tok.data && tok.data.access_token) {
                return { uid: uid.toString(), password: password, name: name, region: region, jwt_token: tok.data.access_token };
            }
        }
        return null;
    } catch (e) { return null; }
}

// HANDLER UTAMA
export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    const name = req.query.name || "NecxaaTeam";
    const region = req.query.region || "ID";
    const count = parseInt(req.query.count) || 1; // <--- INI PARAMETER COUNTNYA

    // Jalanin 'count' secara PARALEL
    const promises = [];
    for (let i = 0; i < count; i++) {
        promises.push(createOneAccount(name, region));
    }
    
    // Tungguin semua selesai
    const results = await Promise.all(promises);
    
    // Filter yang gagal (null)
    const accounts = results.filter(a => a !== null);

    if (accounts.length > 0) {
        return res.status(200).json({ success: true, author: "Necxaa Team (Mass)", accounts: accounts });
    } else {
        return res.status(400).json({ success: false, message: "Gagal generate semua akun" });
    }
}
