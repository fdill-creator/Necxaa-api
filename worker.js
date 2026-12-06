export default {
  async fetch(request, env, ctx) {
    // Handle CORS preflight
    if (request.method === "OPTIONS") {
      return new Response(null, { 
        headers: { 
          "Access-Control-Allow-Origin": "*", 
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS" 
        } 
      });
    }

    const url = new URL(request.url);
    const name = url.searchParams.get("name") || "NecxaaTeam";
    const region = url.searchParams.get("region") || "ID";

    // 1. Generate Password
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let rand = '';
    for (let i = 0; i < 10; i++) rand += chars.charAt(Math.floor(Math.random() * chars.length));
    const password = `Necxaa${rand}-TEAM`;

    // 2. Siapin Payload Register
    const payload = JSON.stringify({
      app_id: 100067,
      client_type: 2,
      password: password,
      source: 2
    });

    // 3. Siapin Kunci Hex & Signature
    const hexKeyStr = "32656534343831396539623435393838343531343130363762323831363231383734643064356437616639643866376530306331653534373135623764316533";
    
    // Ubah string hex jadi Uint8Array (array byte)
    const hexKey = new Uint8Array(hexKeyStr.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));
    
    // Decode jadi string asli (buat client_secret di tahap 2)
    const secretString = new TextDecoder().decode(hexKey);

    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", hexKey, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const signatureBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
    const signature = Array.from(new Uint8Array(signatureBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');

    // 4. Fake IP & UA
    const fakeIp = `${Math.floor(Math.random()*255)+1}.${Math.floor(Math.random()*255)}.${Math.floor(Math.random()*255)}.${Math.floor(Math.random()*255)}`;
    const ua = "Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";

    try {
      // TAHAP 1: REGISTER GUEST
      const regResp = await fetch("https://100067.connect.garena.com/api/v2/oauth/guest:register", {
        method: "POST",
        headers: {
          "User-Agent": ua,
          "Content-Type": "application/json; charset=utf-8",
          "Authorization": `Signature ${signature}`,
          "X-Forwarded-For": fakeIp,
          "X-Real-IP": fakeIp
        },
        body: payload
      });

      const regData = await regResp.json();

      // Cek apakah register sukses
      if (regData && regData.data && regData.data.uid) {
        const uid = regData.data.uid;

        // TAHAP 2: MINTA TOKEN
        const tokenBody = new URLSearchParams({
          uid: uid,
          password: password,
          response_type: "token",
          client_type: "2",
          client_secret: secretString, // <-- INI YANG DIBENERIN
          client_id: "100067"
        }).toString();

        const tokenResp = await fetch("https://100067.connect.garena.com/oauth/guest/token/grant", {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": ua
          },
          body: tokenBody
        });

        const tokenData = await tokenResp.json();

        if (tokenData && tokenData.access_token) {
          // SUKSES BESAR
          return new Response(JSON.stringify({
            success: true,
            author: "Necxaa Team (Cloudflare)",
            accounts: [{
              uid: uid.toString(),
              password: password,
              name: name,
              region: region,
              jwt_token: tokenData.access_token
            }]
          }), {
            headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
          });
        } else {
          // TAHAP 2 GAGAL (Kadang Garena nolak di sini karena IP/Device)
          return new Response(JSON.stringify({ 
            success: false, 
            message: "Gagal dapet token (Tahap 2)", 
            detail: tokenData 
          }), {
            status: 400,
            headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
          });
        }
      }

      // TAHAP 1 GAGAL
      return new Response(JSON.stringify({ 
        success: false, 
        message: "Gagal Register (Tahap 1)", 
        detail: regData 
      }), {
        status: 400,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
      });

    } catch (error) {
      return new Response(JSON.stringify({ 
        success: false, 
        message: "Error System: " + error.message 
      }), {
        status: 500,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
      });
    }
  }
};
