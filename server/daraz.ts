import crypto from "crypto";

/**
 * Robust HMAC-SHA256 signing helper function for Daraz API.
 * 
 * Logic:
 * 1. Sort all parameters (except 'sign' and 'byte_param') alphabetically.
 * 2. Concatenate them as key+value.
 * 3. Add the API path as a prefix.
 * 4. Hash the result using APP_SECRET (HMAC-SHA256).
 * 5. Convert the hash to Uppercase Hex.
 */
export function signRequest(path: string, params: Record<string, any>, secret: string): string {
  // 1. Sort all parameters alphabetically
  const keys = Object.keys(params).sort();
  
  // 2. Concatenate them as key+value
  let queryStr = "";
  for (const key of keys) {
    if (key === "sign" || key === "byte_param") continue;
    queryStr += key + String(params[key]);
  }
  
  // 3. Add the API path as a prefix
  const payload = path + queryStr;
  
  // 4. Hash the result using APP_SECRET and convert to Uppercase Hex
  const hmac = crypto.createHmac("sha256", secret);
  hmac.update(payload);
  
  return hmac.digest("hex").toUpperCase();
}

/**
 * Makes a signed request to Daraz API Gateway.
 */
export async function darazRequest(
  path: string, 
  params: Record<string, any>, 
  appKey: string, 
  appSecret: string, 
  accessToken?: string
) {
  const commonParams: Record<string, any> = {
    app_key: appKey,
    timestamp: Date.now().toString(),
    sign_method: "sha256",
    ...params,
  };

  if (accessToken) {
    commonParams.access_token = accessToken;
  }

  const signature = signRequest(path, commonParams, appSecret);
  commonParams.sign = signature;

  const urlParams = new URLSearchParams();
  for (const [key, value] of Object.entries(commonParams)) {
    urlParams.append(key, String(value));
  }

  const baseUrl = "https://api.daraz.pk/rest";
  const url = `${baseUrl}${path}?${urlParams.toString()}`;

  const res = await fetch(url, {
    method: "GET", // Most Daraz endpoints are GET, though some might be POST
    headers: {
      "Content-Type": "application/json",
    },
  });

  const data = await res.json();
  
  if (data.code !== "0" && data.message) {
    throw new Error(`Daraz API Error (${data.code}): ${data.message}`);
  }
  
  return data;
}
