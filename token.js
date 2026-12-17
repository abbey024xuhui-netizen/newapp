export default async function handler(req,res) {
  res.setHeader("Cache-Control","no-store");
  if(req.method!=="POST") return res.status(405).json({error:"Method not allowed"});
  const secret=process.env.SONIOX_API_KEY;
  if(!secret) return res.status(500).json({error:"Vercel 尚未设置 SONIOX_API_KEY 环境变量"});
  const expected=process.env.EASYTRANS_ACCESS_PIN;
  if(expected && req.headers["x-easytrans-pin"]!==expected) return res.status(401).json({error:"访问密码不正确"});
  try {
    const upstream=await fetch("https://api.soniox.com/v1/auth/temporary-api-key",{
      method:"POST",
      headers:{"Authorization":`Bearer ${secret}`,"Content-Type":"application/json"},
      body:JSON.stringify({usage_type:"transcribe_websocket",expires_in_seconds:60,single_use:true,max_session_duration_seconds:Math.min(1800,Math.max(60,Number(process.env.SONIOX_MAX_SESSION_SECONDS)||600))})
    });
    const data=await upstream.json();
    if(!upstream.ok) return res.status(upstream.status).json({error:data.error_message||data.message||"Soniox 创建临时密钥失败",details:data});
    return res.status(200).json({api_key:data.api_key,expires_at:data.expires_at});
  } catch(e) { return res.status(502).json({error:"连接 Soniox 失败",details:String(e)}); }
}
