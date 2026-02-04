import crypto from 'crypto';

const DARAZ_API_URL = "https://api.daraz.pk/rest";

export function generateSignature(params: Record<string, any>, appSecret: string): string {
  // 1. Sort all parameters (including system parameters) alphabetically
  const keys = Object.keys(params).sort();

  // 2. Concatenate keys and values
  let strToSign = "";
  for (const key of keys) {
    strToSign += key + params[key];
  }

  // 3. HMAC-SHA256 signature
  return crypto.createHmac("sha256", appSecret).update(strToSign).digest("hex").toUpperCase();
}

export async function darazRequest(
  apiPath: string, 
  params: Record<string, any>, 
  appKey: string, 
  appSecret: string, 
  accessToken?: string
) {
  const timestamp = Date.now();
  const systemParams: Record<string, any> = {
    app_key: appKey,
    timestamp: timestamp,
    sign_method: "sha256",
    ...params,
  };

  if (accessToken) {
    systemParams.access_token = accessToken;
  }

  // Generate signature
  const sign = generateSignature(systemParams, appSecret);
  systemParams.sign = sign;

  // Construct URL with query params
  const url = new URL(DARAZ_API_URL + apiPath);
  Object.keys(systemParams).forEach(key => url.searchParams.append(key, String(systemParams[key])));

  console.log(`[Daraz API] Requesting ${url.toString()}`);

  const response = await fetch(url.toString(), {
    method: "POST", // Daraz usually accepts POST for all
    headers: {
      "Content-Type": "application/json;charset=utf-8", // Or form-urlencoded
    },
    // Some endpoints might require body, but REST API often takes params in URL or body. 
    // Replit fetch/node fetch. Let's try URL params first as it's safer for signature matching.
  });

  const data = await response.json();
  if (data.code && data.code !== "0") {
    throw new Error(`Daraz API Error: ${data.msg || data.message} (Code: ${data.code})`);
  }
  return data;
}
