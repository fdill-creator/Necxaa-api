const axios = require('axios');
const crypto = require('crypto');

const HEX_KEY = Buffer.from("32656534343831396539623435393838343531343130363762323831363231383734643064356437616639643866376530306331653534373135623764316533", "hex");

function generatePassword() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let rand = '';
    for (let i = 0; i < 10; i++) rand += chars.charAt(Math.floor(Math.random() * chars.length));
    return `Necxaa${rand}-TEAM`; 
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    const reqName = req.query.name || "NecxaaTeam";
    const reqRegion = req.query.region || "ID";
    const password = generatePassword();
    const payload = { app_id: 100067, client_type: 2, password: password, source: 2 };
    const bodyJson = JSON.stringify(payload);
    
    const hmac = crypto.createHmac('sha256', HEX_KEY);
    hmac.update(bodyJson);
    const signature = hmac.digest('hex');

    try {
        const regResponse = await axios.post('https://100067.connect.garena.com/api/v2/oauth/guest:register', bodyJson, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Linux; Android 12; SM-G991B)',
                'Content-Type': 'application/json; charset=utf-8',
                'Authorization': `Signature ${signature}`,
                'X-Forwarded-For': `${Math.floor(Math.random()*255)}.${Math.floor(Math.random()*255)}.1.1`
            },
            timeout: 15000
        });

        if (regResponse.data && regResponse.data.data && regResponse.data.data.uid) {
            const uid = regResponse.data.data.uid;
            const tokenPayload = new URLSearchParams({
                uid: uid, password: password, response_type: 'token', client_type: '2',
                client_secret: HEX_KEY.toString('utf-8'), client_id: '100067'
            });

            const tokenResponse = await axios.post('https://100067.connect.garena.com/oauth/guest/token/grant', tokenPayload.toString(), {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                timeout: 15000
            });

            if (tokenResponse.data && tokenResponse.data.access_token) {
                return res.status(200).json({
                    success: true, author: "Necxaa Team (Vercel)",
                    accounts: [{ uid: uid.toString(), password: password, name: reqName, region: reqRegion, jwt_token: tokenResponse.data.access_token }]
                });
            }
        }
        return res.status(400).json({ success: false, message: "Gagal dapet token" });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
}
