import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const API_URL = "http://localhost:3001";

function extractToken(request: NextRequest): string {
  const authHeader = request.headers.get("Authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.substring(7);
  }

  const cookieHeader = request.headers.get("Cookie") || "";
  const cookies = Object.fromEntries(
    cookieHeader.split(";").map((c) => {
      const [key, ...val] = c.trim().split("=");
      return [key, val.join("=")];
    }),
  );

  if (cookies["accessToken"]) {
    return cookies["accessToken"];
  }

  if (cookies["auth-storage"]) {
    try {
      const authData = JSON.parse(decodeURIComponent(cookies["auth-storage"]));
      if (authData.state?.accessToken) {
        return authData.state.accessToken;
      }
    } catch {}
  }

  return "";
}

export async function middleware(request: NextRequest) {
  const url = new URL(request.url);
  const apiPath = url.pathname.replace(/^\/api/, "") || "/";
  const apiUrl = `${API_URL}${apiPath}${url.search}`;

  const token = extractToken(request);
  const cookieHeader = request.headers.get("Cookie") || "";

  let body: string | undefined;
  if (request.method === "POST" || request.method === "PUT") {
    body = await request.text();
  }

  const contentType = body ? "application/json" : undefined;
  const requestContentType =
    request.method === "DELETE" && !body ? undefined : contentType;

  try {
    const apiResponse = await fetch(apiUrl, {
      method: request.method,
      headers: {
        ...(requestContentType ? { "Content-Type": requestContentType } : {}),
        Accept: "application/json",
        Authorization: token ? `Bearer ${token}` : "",
        Cookie: cookieHeader,
      },
      body,
    });

    const responseText = await apiResponse.text();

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

    setCookieHeaders.forEach((cookie) => {
      let fixedCookie = cookie
        .replace(/Domain=[^;]+;?/gi, "")
        .replace(/;?\s*Secure/gi, "");

      if (!fixedCookie.toLowerCase().includes("samesite=")) {
        fixedCookie = fixedCookie.replace(/(.*;)/, "$1 SameSite=Lax;");
      } else {
        fixedCookie = fixedCookie.replace(/SameSite=none/gi, "SameSite=Lax");
      }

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
