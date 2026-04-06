import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export async function middleware(request: NextRequest) {
  const url = new URL(request.url);
  const apiPath = url.pathname.replace(/^\/api/, "");
  const apiUrl = `${API_URL}${apiPath}${url.search}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  request.headers.forEach((value, key) => {
    if (key.toLowerCase() !== "host") {
      headers[key] = value;
    }
  });

  let body: string | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    try {
      body = await request.text();
    } catch {
      body = undefined;
    }
  }

  try {
    const apiResponse = await fetch(apiUrl, {
      method: request.method,
      headers,
      body,
      credentials: "include",
    });

    const responseHeaders: Record<string, string> = {
      "Content-Type":
        apiResponse.headers.get("Content-Type") || "application/json",
    };

    const setCookieHeaders = apiResponse.headers.getSetCookie();

    let responseData;
    try {
      responseData = await apiResponse.json();
    } catch {
      responseData = { message: "Invalid response from API" };
    }

    const newResponse = NextResponse.json(responseData, {
      status: apiResponse.status,
      headers: responseHeaders,
    });

    setCookieHeaders.forEach((cookie) => {
      const fixedCookie = cookie
        .replace(/Domain=[^;]+;?/gi, "")
        .replace(/;?\s*Secure/gi, "")
        .replace(/;?\s*SameSite=none/gi, "; SameSite=Lax");

      const hasSameSite = /SameSite=/i.test(fixedCookie);
      const finalCookie = hasSameSite
        ? fixedCookie
        : fixedCookie.replace(/(.*;)/, "$1 SameSite=Lax;");

      newResponse.headers.append("Set-Cookie", finalCookie);
    });

    return newResponse;
  } catch (error) {
    console.error("[Middleware] Proxy error:", error);
    return NextResponse.json(
      { success: false, error: { message: "Failed to connect to API" } },
      { status: 502 },
    );
  }
}

export const config = {
  matcher: ["/api/:path*"],
};
