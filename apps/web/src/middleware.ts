import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const API_URL = "http://localhost:3001";

export async function middleware(request: NextRequest) {
  const url = new URL(request.url);
  const apiPath = url.pathname.replace(/^\/api/, "") || "/";
  const apiUrl = `${API_URL}${apiPath}${url.search}`;

  console.log("[Middleware] Processing:", request.method, apiUrl);

  let body: string | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    body = await request.text();
    console.log("[Middleware] Body:", body);
  }

  try {
    const apiResponse = await fetch(apiUrl, {
      method: request.method,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: request.headers.get("Authorization") || "",
        Cookie: request.headers.get("Cookie") || "",
      },
      body,
    });

    console.log("[Middleware] API Response Status:", apiResponse.status);

    const responseText = await apiResponse.text();
    console.log("[Middleware] API Response:", responseText.substring(0, 200));

    let responseData;
    try {
      responseData = JSON.parse(responseText);
    } catch {
      responseData = { raw: responseText };
    }

    const newResponse = NextResponse.json(responseData, {
      status: apiResponse.status,
    });

    const setCookieHeaders = apiResponse.headers.getSetCookie();
    console.log("[Middleware] Set-Cookie headers:", setCookieHeaders.length);

    const frontendHost = request.headers.get("host") || "localhost:3000";

    setCookieHeaders.forEach((cookie) => {
      let fixedCookie = cookie
        .replace(/Domain=[^;]+;?/gi, "")
        .replace(/;?\s*Secure/gi, "");

      if (!fixedCookie.toLowerCase().includes("samesite=")) {
        fixedCookie = fixedCookie.replace(/(.*;)/, "$1 SameSite=Lax;");
      } else {
        fixedCookie = fixedCookie.replace(/SameSite=none/gi, "SameSite=Lax");
      }

      console.log(
        "[Middleware] Setting cookie:",
        fixedCookie.substring(0, 100),
      );
      newResponse.headers.append("Set-Cookie", fixedCookie);
    });

    return newResponse;
  } catch (error) {
    console.error("[Middleware] Error:", error);
    return NextResponse.json(
      { success: false, error: { message: "Proxy error" } },
      { status: 502 },
    );
  }
}

export const config = {
  matcher: ["/api/:path*"],
};
