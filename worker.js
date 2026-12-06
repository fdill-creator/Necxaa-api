export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" } });
    }
    const url = new URL(request.url);
    const name = url.searchParams.get("name") || "NecxaaTeam";
    const region = url.searchParams.get("region") || "ID";
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let rand = '';
    for (let i = 0; i < 10; i++) rand += chars.charAt(Math.floor(Math.random() * chars.length));
    const password = `Necxaa${rand}-TEAM`;
    const payload = JSON.stringify({ app_id: 100067, client_type: 2, password: password, source: 2 });
    const hexKeyStr = "32656534343831396539623435393838343531343130363762323831363231383734643064356437616639643866376530306331653534373135623764316533";
    const hexKey = new Uint8Array(hexKeyStr.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", hexKey, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const signatureBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
    const signature = Array.from(new Uint8Array(signatureBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
    const fakeIp = `${Math.floor(Math.random()*255)+1}.${Math.floor(Math.random()*255)}.1.1`;
    const ua = "Mozilla/5.0 (Linux; Android 13; SM-G991B)";
    try {
      const regResp = await fetch("https://100067.connect.garena.com/api/v2/oauth/guest:register", {
        method: "POST",
        headers: { "User-Agent": ua, "Content-Type": "application/json; charset=utf-8", "Authorization": `Signature ${signature}`, "X-Forwarded-For": fakeIp, "X-Real-IP": fakeIp },
        body: payload
      });
      const regData = await regResp.json();
      if (regData && regData.data && regData.data.uid) {
        const uid = regData.data.uid;
        const tokenBody = new URLSearchParams({ uid: uid, password: password, response_type: "token", client_type: "2", client_secret: hexKeyStr, client_id: "100067" }).toString();
        const tokenResp = await fetch("https://100067.connect.garena.com/oauth/guest/token/grant", {
          method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": ua }, body: tokenBody
        });
        const tokenData = await tokenResp.json();
        if (tokenData && tokenData.access_token) {
          return new Response(JSON.stringify({ success: true, author: "Necxaa Team (Cloudflare)", accounts: [{ uid: uid.toString(), password: password, name: name, region: region, jwt_token: tokenData.access_token }] }), { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
        }
      }
      return new Response(JSON.stringify({ success: false, message: "Gagal dapet token" }), { status: 400, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
    } catch (error) {
      return new Response(JSON.stringify({ success: false, message: error.message }), { status: 500, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
    }
  }
};
